-- Stage 5R: gradebook-first setup and safe XLSX score exchange.
begin;
alter table public.assessments alter column assessment_date drop not null;
create or replace function public.validate_assessment_setup()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_term_start date;
  v_term_end date;
  v_category_active boolean;
  v_weight_total numeric(7,2);
begin
  select t.start_date, t.end_date
    into v_term_start, v_term_end
  from public.course_offerings co
  join public.terms t on t.id = co.term_id and t.school_id = co.school_id
  where co.id = new.course_offering_id and co.school_id = new.school_id;

  if new.assessment_date is not null and (v_term_start is null
     or new.assessment_date < v_term_start
     or new.assessment_date > v_term_end) then
    raise exception 'Assessment date must fall within the offering semester';
  end if;

  select ac.is_active into v_category_active
  from public.assessment_categories ac
  where ac.id = new.category_id
    and ac.course_offering_id = new.course_offering_id
    and ac.school_id = new.school_id;

  if not coalesce(v_category_active, false) then
    raise exception 'Assessment category must be active';
  end if;

  if tg_op = 'INSERT' and new.status <> 'DRAFT' then
    raise exception 'New assessments must begin as DRAFT';
  end if;

  if tg_op = 'UPDATE' then
    if old.status = 'ARCHIVED' and new is distinct from old then
      raise exception 'Archived assessments are read-only';
    end if;

    if new.status is distinct from old.status then
      if old.status = 'DRAFT' and new.status = 'ACTIVE' then
        null; -- Weights gate finalization, never score entry.
      elsif not (old.status = 'ACTIVE' and new.status = 'ARCHIVED') then
        raise exception 'Assessment status must follow DRAFT to ACTIVE to ARCHIVED';
      end if;
    end if;

    if exists (
      select 1 from public.student_scores ss where ss.assessment_id = old.id
    ) and (
      new.category_id is distinct from old.category_id
      or new.max_score is distinct from old.max_score
    ) then
      raise exception 'Scored assessments cannot change category or maximum score';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.protect_assessment_category()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if exists (
      select 1 from public.assessments a where a.category_id = old.id
    ) then
      raise exception 'Categories used by assessments cannot be deleted';
    end if;
    return old;
  end if;

  if old.is_active and not new.is_active and exists (
    select 1 from public.assessments a
    where a.category_id = old.id and a.status = 'ACTIVE'
  ) then
    raise exception 'Categories with active assessments cannot be archived';
  end if;

  return new;
end;
$$;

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
  do update set status = 'ACTIVE' where public.course_enrollments.status is distinct from 'ACTIVE';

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
    score_status = excluded.score_status
  where (public.student_scores.score, public.student_scores.score_status)
    is distinct from (excluded.score, excluded.score_status);

  return v_entry_count;
end;
$$;


-- Guard the existing finalization API as well as future UI entrypoints.
create function public.require_finalization_weights() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'FINALIZED' and old.status is distinct from new.status and
     (select coalesce(sum(weight_percent),0) from public.assessment_categories
      where course_offering_id=new.course_offering_id and is_active) <> 100 then
    raise exception 'Active category weights must total exactly 100 percent before finalization';
  end if;
  return new;
end; $$;
create trigger gradebooks_finalization_weights before update on public.gradebooks
for each row execute function public.require_finalization_weights();
revoke all on function public.require_finalization_weights() from public, anon, authenticated;

-- Only create the default for a genuinely empty editable setup, under one lock.
create function public.ensure_classwork_category(p_course_offering_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_school uuid; v_id uuid;
begin
  select school_id into v_school from public.gradebooks
    where course_offering_id=p_course_offering_id for update;
  if auth.uid() is null or not public.can_edit_course(p_course_offering_id) then
    raise exception 'This gradebook is read-only or you are not assigned to it';
  end if;
  select id into v_id from public.assessment_categories
    where course_offering_id=p_course_offering_id order by sort_order,created_at limit 1;
  if v_id is null then
    insert into public.assessment_categories(school_id,course_offering_id,name,weight_percent)
      values(v_school,p_course_offering_id,'งานระหว่างเรียน',100) returning id into v_id;
  end if;
  return v_id;
end; $$;
revoke all on function public.ensure_classwork_category(uuid) from public,anon;
grant execute on function public.ensure_classwork_category(uuid) to authenticated;

create function public.quick_add_assessment(p_course_offering_id uuid,p_category_id uuid,p_title text,p_max_score numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_school uuid;
begin
  select school_id into v_school from public.gradebooks where course_offering_id=p_course_offering_id for update;
  if auth.uid() is null or not public.can_edit_course(p_course_offering_id) then
    raise exception 'This gradebook is read-only or you are not assigned to it';
  end if;
  if p_title is null or btrim(p_title)='' or length(p_title)>200 or p_max_score is null or p_max_score<=0 then
    raise exception 'Invalid assignment title or maximum';
  end if;
  insert into public.assessments(school_id,course_offering_id,category_id,title,max_score,sort_order)
    select v_school,p_course_offering_id,p_category_id,btrim(p_title),p_max_score,coalesce(max(sort_order),0)+1
    from public.assessments where course_offering_id=p_course_offering_id returning id into v_id;
  update public.assessments set status='ACTIVE' where id=v_id;
  return v_id;
end; $$;
revoke all on function public.quick_add_assessment(uuid,uuid,text,numeric) from public,anon;
grant execute on function public.quick_add_assessment(uuid,uuid,text,numeric) to authenticated;

-- Immutable export snapshots identify system templates without trusting editable Excel labels.
create table public.score_templates (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  course_offering_id uuid not null references public.course_offerings(id) on delete restrict,
  created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  manifest jsonb not null,
  created_at timestamptz not null default now()
);
create index score_templates_school_idx on public.score_templates(school_id);
create index score_templates_offering_idx on public.score_templates(course_offering_id);
create index score_templates_creator_idx on public.score_templates(created_by);
alter table public.score_templates enable row level security;
create policy score_templates_read on public.score_templates for select to authenticated using (
  public.has_school_role(school_id,array['ADMIN']::text[]) or public.is_course_teacher(course_offering_id)
);
create policy score_templates_create on public.score_templates for insert to authenticated with check (
  created_by=(select auth.uid()) and public.can_edit_course(course_offering_id)
  and exists(select 1 from public.course_offerings co where co.id=score_templates.course_offering_id and co.school_id=score_templates.school_id)
);
revoke all on public.score_templates from public,anon,authenticated;
grant select,insert on public.score_templates to authenticated;

-- Preview expectations are checked inside the same transaction as score writes.
-- Existing save API locks this same gradebook; row locks also protect direct RLS writes.
create function public.import_score_cells(p_course_offering_id uuid,p_entries jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; v_current public.student_scores; v_assessment public.assessments;
  v_school uuid; v_count integer;
begin
  select school_id into v_school from public.gradebooks where course_offering_id=p_course_offering_id for update;
  if auth.uid() is null or not public.can_edit_course(p_course_offering_id) then
    raise exception 'This gradebook is read-only or you are not assigned to it';
  end if;
  if jsonb_typeof(p_entries) is distinct from 'array' or jsonb_array_length(p_entries)>10000 then
    raise exception 'Invalid import entries';
  end if;
  for r in select * from jsonb_to_recordset(p_entries) as x(enrollment_id uuid,assessment_id uuid,
      expected_version text,expected_status text,expected_score numeric,max_score numeric,category_id uuid)
    order by assessment_id,enrollment_id
  loop
    select * into v_assessment from public.assessments where id=r.assessment_id
      and course_offering_id=p_course_offering_id for share;
    if not found or v_assessment.status<>'ACTIVE' or v_assessment.max_score is distinct from r.max_score
       or v_assessment.category_id is distinct from r.category_id then
      raise exception 'Import changed; refresh preview';
    end if;
    perform 1 from public.enrollments e join public.course_offerings co on co.id=p_course_offering_id
      join public.terms t on t.id=co.term_id where e.id=r.enrollment_id and e.status='ACTIVE'
      and e.section_id=co.section_id and e.academic_year_id=t.academic_year_id and e.school_id=v_school
      for share of e,co,t;
    if not found then raise exception 'Import changed; refresh preview'; end if;
    perform 1 from public.course_enrollments where enrollment_id=r.enrollment_id
      and course_offering_id=p_course_offering_id for update;
    select ss.* into v_current from public.student_scores ss join public.course_enrollments ce
      on ce.id=ss.course_enrollment_id where ce.enrollment_id=r.enrollment_id
      and ce.course_offering_id=p_course_offering_id and ss.assessment_id=r.assessment_id for update of ss;
    if v_current.updated_at is distinct from r.expected_version::timestamptz
       or v_current.score_status is distinct from r.expected_status
       or v_current.score is distinct from r.expected_score then
      raise exception 'Import changed; refresh preview';
    end if;
  end loop;
  select public.save_score_grid(p_course_offering_id,p_entries) into v_count;
  return v_count;
end; $$;
revoke all on function public.import_score_cells(uuid,jsonb) from public,anon;
grant execute on function public.import_score_cells(uuid,jsonb) to authenticated;
-- Serialize direct table writes with the guarded score APIs and finalization.
create function public.lock_gradebook_for_data_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_offering uuid; v_status text;
begin
  if tg_op='DELETE' then v_offering:=old.course_offering_id;
  else v_offering:=new.course_offering_id; end if;
  select status into v_status from public.gradebooks where course_offering_id=v_offering for update;
  if current_setting('role',true)='authenticated' and v_status not in ('DRAFT','CORRECTION_REQUESTED') then
    raise exception 'This gradebook is read-only';
  end if;
  if tg_op='UPDATE' and old.course_offering_id is distinct from new.course_offering_id then
    raise exception 'Cannot move gradebook records between offerings';
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end; $$;
revoke all on function public.lock_gradebook_for_data_write() from public,anon,authenticated;
create trigger assessments_00_lock before insert or update or delete on public.assessments
for each row execute function public.lock_gradebook_for_data_write();
create trigger categories_00_lock before insert or update or delete on public.assessment_categories
for each row execute function public.lock_gradebook_for_data_write();
create trigger scores_00_lock before insert or update or delete on public.student_scores
for each row execute function public.lock_gradebook_for_data_write();
commit;
