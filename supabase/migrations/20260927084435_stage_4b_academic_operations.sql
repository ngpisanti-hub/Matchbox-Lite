-- Matchbox Lite — Stage 4B academic operations

begin;

-- Preserve the legacy account link while adding the stable teacher master ID.
alter table public.course_offerings add column teacher_id uuid;

update public.course_offerings co
set teacher_id = t.id
from public.teachers t
where t.school_id = co.school_id and t.profile_id = co.teacher_user_id;

do $$
begin
  if exists (select 1 from public.course_offerings where teacher_id is null) then
    raise exception 'Every existing course offering must map to a teacher master record';
  end if;
end;
$$;

drop trigger course_offerings_validate_teacher on public.course_offerings;

alter table public.course_offerings
  alter column teacher_id set not null,
  alter column teacher_user_id drop not null,
  add constraint course_offerings_teacher_school_fkey
    foreign key (teacher_id, school_id)
    references public.teachers(id, school_id) on delete restrict;

create index course_offerings_teacher_master_idx
  on public.course_offerings (teacher_id, term_id)
  where status = 'ACTIVE';

create or replace function public.is_course_teacher(p_course_offering_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.course_offerings co
    join public.teachers t on t.id = co.teacher_id and t.school_id = co.school_id
    join public.school_memberships sm
      on sm.school_id = co.school_id
     and sm.user_id = t.profile_id
     and sm.role = 'TEACHER'
     and sm.is_active
    where co.id = p_course_offering_id
      and t.profile_id = (select auth.uid())
  );
$$;

create or replace function public.validate_course_offering_teacher()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.teacher_id is distinct from old.teacher_id then
    if not exists (
      select 1 from public.teachers t
      where t.id = new.teacher_id and t.school_id = new.school_id and t.is_active
    ) then
      raise exception 'Assigned teacher must be active in the school';
    end if;
  end if;

  if new.teacher_user_id is not null and not exists (
    select 1 from public.teachers t
    where t.id = new.teacher_id
      and t.school_id = new.school_id
      and t.profile_id = new.teacher_user_id
  ) then
    raise exception 'Legacy teacher account link must match the assigned teacher record';
  end if;

  return new;
end;
$$;

create trigger course_offerings_validate_teacher
before insert or update of school_id, teacher_id, teacher_user_id
on public.course_offerings
for each row execute function public.validate_course_offering_teacher();

create or replace function public.validate_course_offering_academic_year()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  term_year_id uuid;
  term_status text;
  section_year_id uuid;
  section_active boolean;
  subject_active boolean;
begin
  select academic_year_id, status into term_year_id, term_status
  from public.terms where id = new.term_id and school_id = new.school_id;

  select academic_year_id, is_active into section_year_id, section_active
  from public.sections where id = new.section_id and school_id = new.school_id;

  select is_active into subject_active
  from public.subjects where id = new.subject_id and school_id = new.school_id;

  if term_year_id is null or section_year_id is null or term_year_id <> section_year_id then
    raise exception 'Course offering term and section must belong to the same academic year';
  end if;

  if tg_op = 'INSERT'
     or new.term_id is distinct from old.term_id
     or new.section_id is distinct from old.section_id
     or new.subject_id is distinct from old.subject_id then
    if term_status = 'CLOSED' or not coalesce(section_active, false) or not coalesce(subject_active, false) then
      raise exception 'New course offerings require an open term, active section, and active subject';
    end if;
  end if;

  return new;
end;
$$;

-- The annual enrollment remains the current placement. Replaced placements
-- are copied to immutable history before the current row changes.
update public.enrollments e
set enrolled_on = coalesce(
  e.enrolled_on,
  (select min(t.start_date) from public.terms t
   where t.academic_year_id = e.academic_year_id and t.school_id = e.school_id),
  (select ay.start_date from public.academic_years ay
   where ay.id = e.academic_year_id and ay.school_id = e.school_id)
);

alter table public.enrollments
  alter column enrolled_on set not null,
  add constraint enrollments_status_dates_valid check (
    (status = 'ACTIVE' and withdrawn_on is null)
    or (status in ('TRANSFERRED', 'WITHDRAWN', 'GRADUATED') and withdrawn_on is not null)
  );

create table public.enrollment_history (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  enrollment_id uuid not null,
  student_id uuid not null,
  academic_year_id uuid not null,
  section_id uuid not null,
  enrollment_number integer,
  status text not null,
  effective_from date not null,
  effective_to date not null,
  change_type text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (id, school_id),
  foreign key (enrollment_id, school_id)
    references public.enrollments(id, school_id) on delete restrict,
  foreign key (student_id, school_id)
    references public.students(id, school_id) on delete restrict,
  foreign key (academic_year_id, school_id)
    references public.academic_years(id, school_id) on delete restrict,
  foreign key (section_id, school_id)
    references public.sections(id, school_id) on delete restrict,
  constraint enrollment_history_number_valid check (enrollment_number is null or enrollment_number > 0),
  constraint enrollment_history_status_valid check (status in ('TRANSFERRED', 'WITHDRAWN', 'GRADUATED')),
  constraint enrollment_history_dates_valid check (effective_to >= effective_from),
  constraint enrollment_history_change_valid check (change_type in ('TRANSFER', 'WITHDRAWAL', 'GRADUATION'))
);

create index enrollment_history_student_year_idx
  on public.enrollment_history (student_id, academic_year_id, effective_from desc);
create index enrollment_history_enrollment_idx
  on public.enrollment_history (enrollment_id, created_at desc);

create trigger audit_enrollment_history
after insert or update or delete on public.enrollment_history
for each row execute function public.write_audit_event();

alter table public.enrollment_history enable row level security;

create policy enrollment_history_select_admin on public.enrollment_history
for select to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy enrollment_history_insert_admin on public.enrollment_history
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

revoke all on table public.enrollment_history from anon;
grant select, insert on table public.enrollment_history to authenticated;

create or replace function public.validate_annual_enrollment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  year_start date;
  year_end date;
  year_status text;
  section_year_id uuid;
  section_active boolean;
begin
  select start_date, end_date, status into year_start, year_end, year_status
  from public.academic_years
  where id = new.academic_year_id and school_id = new.school_id;

  select academic_year_id, is_active into section_year_id, section_active
  from public.sections
  where id = new.section_id and school_id = new.school_id;

  if year_start is null or section_year_id is null or section_year_id <> new.academic_year_id then
    raise exception 'Enrollment section must belong to the selected academic year';
  end if;

  if new.enrolled_on < year_start or new.enrolled_on > year_end
     or (new.withdrawn_on is not null and new.withdrawn_on > year_end) then
    raise exception 'Enrollment dates must fall within the academic year';
  end if;

  if tg_op = 'INSERT'
     or new.section_id is distinct from old.section_id
     or new.academic_year_id is distinct from old.academic_year_id then
    if year_status = 'CLOSED' or not coalesce(section_active, false) then
      raise exception 'New enrollment placement requires an open academic year and active section';
    end if;
  end if;

  return new;
end;
$$;

create trigger enrollments_validate_annual_placement
before insert or update of school_id, academic_year_id, section_id, enrolled_on, withdrawn_on, status
on public.enrollments
for each row execute function public.validate_annual_enrollment();

create or replace function public.transfer_student_enrollment(
  p_enrollment_id uuid,
  p_new_section_id uuid,
  p_effective_date date
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_enrollment public.enrollments;
begin
  select * into current_enrollment
  from public.enrollments where id = p_enrollment_id for update;

  if current_enrollment.id is null
     or not public.has_school_role(current_enrollment.school_id, array['ADMIN']::text[]) then
    raise exception 'Enrollment not found or access denied';
  end if;
  if current_enrollment.status <> 'ACTIVE' then
    raise exception 'Only an active enrollment can be transferred';
  end if;
  if current_enrollment.section_id = p_new_section_id then
    raise exception 'Transfer destination must be a different section';
  end if;
  if p_effective_date <= current_enrollment.enrolled_on then
    raise exception 'Transfer date must be after the current enrollment start date';
  end if;

  insert into public.enrollment_history (
    school_id, enrollment_id, student_id, academic_year_id, section_id,
    enrollment_number, status, effective_from, effective_to, change_type, created_by
  ) values (
    current_enrollment.school_id, current_enrollment.id, current_enrollment.student_id,
    current_enrollment.academic_year_id, current_enrollment.section_id,
    current_enrollment.enrollment_number, 'TRANSFERRED', current_enrollment.enrolled_on,
    p_effective_date - 1, 'TRANSFER', (select auth.uid())
  );

  update public.enrollments
  set section_id = p_new_section_id,
      status = 'ACTIVE',
      enrolled_on = p_effective_date,
      withdrawn_on = null
  where id = current_enrollment.id;

  return current_enrollment.id;
end;
$$;

revoke all on function public.transfer_student_enrollment(uuid, uuid, date) from public, anon;
grant execute on function public.transfer_student_enrollment(uuid, uuid, date) to authenticated;

create or replace function public.close_student_enrollment(
  p_enrollment_id uuid,
  p_target_status text,
  p_effective_date date
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_enrollment public.enrollments;
  history_change_type text;
begin
  select * into current_enrollment
  from public.enrollments where id = p_enrollment_id for update;

  if current_enrollment.id is null
     or not public.has_school_role(current_enrollment.school_id, array['ADMIN']::text[]) then
    raise exception 'Enrollment not found or access denied';
  end if;
  if current_enrollment.status <> 'ACTIVE' then
    raise exception 'Only an active enrollment can be closed';
  end if;
  if p_target_status not in ('WITHDRAWN', 'GRADUATED') then
    raise exception 'Enrollment can only be closed as withdrawn or graduated';
  end if;
  if p_effective_date < current_enrollment.enrolled_on then
    raise exception 'Closing date cannot be before the enrollment start date';
  end if;

  history_change_type := case
    when p_target_status = 'GRADUATED' then 'GRADUATION'
    else 'WITHDRAWAL'
  end;

  insert into public.enrollment_history (
    school_id, enrollment_id, student_id, academic_year_id, section_id,
    enrollment_number, status, effective_from, effective_to, change_type, created_by
  ) values (
    current_enrollment.school_id, current_enrollment.id, current_enrollment.student_id,
    current_enrollment.academic_year_id, current_enrollment.section_id,
    current_enrollment.enrollment_number, p_target_status, current_enrollment.enrolled_on,
    p_effective_date, history_change_type, (select auth.uid())
  );

  update public.enrollments
  set status = p_target_status,
      withdrawn_on = p_effective_date
  where id = current_enrollment.id;

  return current_enrollment.id;
end;
$$;

revoke all on function public.close_student_enrollment(uuid, text, date) from public, anon;
grant execute on function public.close_student_enrollment(uuid, text, date) to authenticated;

-- Rosters derive from active annual placement plus assigned offering.
create or replace function public.can_view_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.id = p_student_id
      and (
        public.has_school_role(s.school_id, array['ADMIN']::text[])
        or exists (
          select 1
          from public.enrollments e
          join public.course_offerings co on co.section_id = e.section_id
          join public.terms t on t.id = co.term_id and t.academic_year_id = e.academic_year_id
          where e.student_id = s.id
            and e.status = 'ACTIVE'
            and co.status = 'ACTIVE'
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
  or (
    status = 'ACTIVE'
    and exists (
      select 1
      from public.course_offerings co
      join public.terms t on t.id = co.term_id and t.academic_year_id = enrollments.academic_year_id
      where co.section_id = enrollments.section_id
        and co.status = 'ACTIVE'
        and public.is_course_teacher(co.id)
    )
  )
);

revoke all on function public.validate_course_offering_teacher() from public, anon, authenticated;
revoke all on function public.validate_annual_enrollment() from public, anon, authenticated;

commit;
