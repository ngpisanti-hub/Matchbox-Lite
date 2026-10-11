-- Matchbox Lite — Stage 5B spreadsheet score entry

begin;

-- Assigned teachers need to see the live annual roster before a course roster
-- row exists. Course roster rows are materialized only when scores are saved.
create or replace function public.can_view_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.students s
    where s.id = p_student_id
      and (
        public.has_school_role(s.school_id, array['ADMIN']::text[])
        or exists (
          select 1
          from public.enrollments e
          join public.course_offerings co on co.section_id = e.section_id
          join public.terms t
            on t.id = co.term_id
           and t.academic_year_id = e.academic_year_id
          where e.student_id = s.id
            and e.school_id = s.school_id
            and e.status = 'ACTIVE'
            and public.is_course_teacher(co.id)
        )
      )
  );
$$;

drop policy enrollments_select_authorized on public.enrollments;
create policy enrollments_select_authorized on public.enrollments
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or exists (
    select 1
    from public.course_offerings co
    join public.terms t
      on t.id = co.term_id
     and t.academic_year_id = enrollments.academic_year_id
    where co.section_id = enrollments.section_id
      and co.school_id = enrollments.school_id
      and enrollments.status = 'ACTIVE'
      and public.is_course_teacher(co.id)
  )
);

alter table public.student_scores
  drop constraint student_scores_status_valid,
  drop constraint student_scores_status_consistent,
  add constraint student_scores_status_valid
    check (score_status in ('SCORED', 'MISSING', 'ABSENT', 'EXEMPT', 'INCOMPLETE')),
  add constraint student_scores_status_consistent check (
    (score_status = 'SCORED' and score is not null)
    or (score_status <> 'SCORED' and score is null)
  );

create or replace function public.validate_student_score()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_max_score numeric(10,2);
  v_assessment_status text;
  v_enrollment_status text;
begin
  select a.max_score, a.status
    into v_max_score, v_assessment_status
  from public.assessments a
  where a.id = new.assessment_id
    and a.course_offering_id = new.course_offering_id
    and a.school_id = new.school_id
  for key share;

  if v_assessment_status is distinct from 'ACTIVE' then
    raise exception 'Scores can only be entered for active assessments';
  end if;

  select ce.status into v_enrollment_status
  from public.course_enrollments ce
  where ce.id = new.course_enrollment_id
    and ce.course_offering_id = new.course_offering_id
    and ce.school_id = new.school_id
  for key share;

  if v_enrollment_status is distinct from 'ACTIVE' then
    raise exception 'Scores can only be entered for active course enrollments';
  end if;

  if new.score is not null and new.score > v_max_score then
    raise exception 'Score cannot exceed assessment maximum';
  end if;

  return new;
end;
$$;

drop trigger student_scores_validate on public.student_scores;
create trigger student_scores_validate
before insert or update of assessment_id, course_enrollment_id, score, score_status
on public.student_scores
for each row execute function public.validate_student_score();

-- Save a pasted/edited grid atomically. The caller sends annual enrollment IDs;
-- the function safely materializes the stable course roster IDs required by scores.
create or replace function public.save_score_grid(
  p_course_offering_id uuid,
  p_entries jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_school_id uuid;
  v_entry_count integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if jsonb_typeof(p_entries) is distinct from 'array' then
    raise exception 'Score entries must be an array';
  end if;

  v_entry_count := jsonb_array_length(p_entries);
  if v_entry_count > 10000 then
    raise exception 'Too many score entries in one save';
  end if;

  select co.school_id into v_school_id
  from public.course_offerings co
  join public.gradebooks gb on gb.course_offering_id = co.id
  where co.id = p_course_offering_id
  for update of gb;

  if v_school_id is null or not public.can_edit_course(p_course_offering_id) then
    raise exception 'This gradebook is read-only or you are not assigned to it';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_entries) as entry(
      enrollment_id uuid,
      assessment_id uuid,
      score_status text,
      score numeric
    )
    where entry.enrollment_id is null
       or entry.assessment_id is null
       or entry.score_status is null
  ) then
    raise exception 'Every score entry needs stable enrollment and assessment IDs';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_entries) as entry(
      enrollment_id uuid,
      assessment_id uuid,
      score_status text,
      score numeric
    )
    group by entry.enrollment_id, entry.assessment_id
    having count(*) > 1
  ) then
    raise exception 'Duplicate cells are not allowed in one save';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_entries) as entry(
      enrollment_id uuid,
      assessment_id uuid,
      score_status text,
      score numeric
    )
    where entry.score_status not in ('SCORED', 'MISSING', 'ABSENT', 'EXEMPT', 'INCOMPLETE', 'NOT_GRADED')
       or (entry.score_status = 'SCORED' and (entry.score is null or entry.score < 0))
       or (entry.score_status <> 'SCORED' and entry.score is not null)
  ) then
    raise exception 'Invalid score status or value';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_entries) as entry(
      enrollment_id uuid,
      assessment_id uuid,
      score_status text,
      score numeric
    )
    left join public.course_offerings co on co.id = p_course_offering_id
    left join public.terms t on t.id = co.term_id and t.school_id = co.school_id
    left join public.enrollments e
      on e.id = entry.enrollment_id
     and e.school_id = v_school_id
     and e.academic_year_id = t.academic_year_id
     and e.section_id = co.section_id
     and e.status = 'ACTIVE'
    where e.id is null
  ) then
    raise exception 'A student is not active in this class roster';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_entries) as entry(
      enrollment_id uuid,
      assessment_id uuid,
      score_status text,
      score numeric
    )
    left join public.assessments a
      on a.id = entry.assessment_id
     and a.course_offering_id = p_course_offering_id
     and a.school_id = v_school_id
     and a.status = 'ACTIVE'
    where a.id is null
       or (entry.score_status = 'SCORED' and entry.score > a.max_score)
  ) then
    raise exception 'An assessment is unavailable or a score exceeds its maximum';
  end if;

  insert into public.course_enrollments (
    school_id,
    course_offering_id,
    enrollment_id,
    status
  )
  select distinct
    v_school_id,
    p_course_offering_id,
    entry.enrollment_id,
    'ACTIVE'
  from jsonb_to_recordset(p_entries) as entry(
    enrollment_id uuid,
    assessment_id uuid,
    score_status text,
    score numeric
  )
  on conflict (course_offering_id, enrollment_id)
  do update set status = 'ACTIVE';

  delete from public.student_scores ss
  using public.course_enrollments ce,
    jsonb_to_recordset(p_entries) as entry(
      enrollment_id uuid,
      assessment_id uuid,
      score_status text,
      score numeric
    )
  where entry.score_status = 'NOT_GRADED'
    and ce.course_offering_id = p_course_offering_id
    and ce.enrollment_id = entry.enrollment_id
    and ss.course_enrollment_id = ce.id
    and ss.assessment_id = entry.assessment_id;

  insert into public.student_scores (
    school_id,
    course_offering_id,
    assessment_id,
    course_enrollment_id,
    score,
    score_status
  )
  select
    v_school_id,
    p_course_offering_id,
    entry.assessment_id,
    ce.id,
    entry.score,
    entry.score_status
  from jsonb_to_recordset(p_entries) as entry(
    enrollment_id uuid,
    assessment_id uuid,
    score_status text,
    score numeric
  )
  join public.course_enrollments ce
    on ce.course_offering_id = p_course_offering_id
   and ce.enrollment_id = entry.enrollment_id
  where entry.score_status <> 'NOT_GRADED'
  on conflict (assessment_id, course_enrollment_id)
  do update set
    score = excluded.score,
    score_status = excluded.score_status;

  return v_entry_count;
end;
$$;

revoke all on function public.validate_student_score() from public, anon, authenticated;
revoke all on function public.can_view_student(uuid) from public;
grant execute on function public.can_view_student(uuid) to authenticated;
revoke all on function public.save_score_grid(uuid, jsonb) from public, anon;
grant execute on function public.save_score_grid(uuid, jsonb) to authenticated;

commit;
