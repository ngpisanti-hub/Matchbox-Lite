-- Matchbox Lite — Stage 1 initial schema
-- PostgreSQL / Supabase

begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  first_name text,
  last_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name_th text not null,
  name_en text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint schools_code_not_blank check (btrim(code) <> ''),
  constraint schools_name_th_not_blank check (btrim(name_th) <> '')
);

create unique index schools_code_unique_ci on public.schools (lower(code));

create table public.school_memberships (
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (school_id, user_id, role),
  constraint school_memberships_role_valid check (role in ('ADMIN', 'TEACHER'))
);

create index school_memberships_user_idx
  on public.school_memberships (user_id, school_id)
  where is_active;

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  name text not null,
  start_date date not null,
  end_date date not null,
  status text not null default 'PLANNED',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (school_id, name),
  constraint academic_years_dates_valid check (end_date >= start_date),
  constraint academic_years_status_valid check (status in ('PLANNED', 'ACTIVE', 'CLOSED'))
);

create unique index academic_years_one_active_per_school
  on public.academic_years (school_id)
  where status = 'ACTIVE';

create table public.terms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  academic_year_id uuid not null,
  name text not null,
  term_number smallint not null,
  start_date date not null,
  end_date date not null,
  status text not null default 'PLANNED',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (academic_year_id, term_number),
  foreign key (academic_year_id, school_id)
    references public.academic_years(id, school_id) on delete restrict,
  constraint terms_number_valid check (term_number > 0),
  constraint terms_dates_valid check (end_date >= start_date),
  constraint terms_status_valid check (status in ('PLANNED', 'ACTIVE', 'CLOSED'))
);

create index terms_school_year_idx on public.terms (school_id, academic_year_id);

create unique index terms_one_active_per_school
  on public.terms (school_id)
  where status = 'ACTIVE';

create table public.grade_levels (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  code text not null,
  name_th text not null,
  name_en text,
  sort_order smallint not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (school_id, code),
  unique (school_id, sort_order),
  constraint grade_levels_sort_valid check (sort_order > 0)
);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  grade_level_id uuid not null,
  code text not null,
  name_th text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (school_id, code),
  foreign key (grade_level_id, school_id)
    references public.grade_levels(id, school_id) on delete restrict
);

create index sections_grade_level_idx on public.sections (school_id, grade_level_id);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  student_code text not null,
  title_th text,
  first_name_th text not null,
  last_name_th text not null,
  nickname_th text,
  status text not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (school_id, student_code),
  constraint students_status_valid check (status in ('ACTIVE', 'INACTIVE')),
  constraint students_first_name_not_blank check (btrim(first_name_th) <> ''),
  constraint students_last_name_not_blank check (btrim(last_name_th) <> '')
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  student_id uuid not null,
  academic_year_id uuid not null,
  section_id uuid not null,
  enrollment_number integer,
  status text not null default 'ACTIVE',
  enrolled_on date,
  withdrawn_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (student_id, academic_year_id),
  foreign key (student_id, school_id)
    references public.students(id, school_id) on delete restrict,
  foreign key (academic_year_id, school_id)
    references public.academic_years(id, school_id) on delete restrict,
  foreign key (section_id, school_id)
    references public.sections(id, school_id) on delete restrict,
  constraint enrollments_number_valid check (enrollment_number is null or enrollment_number > 0),
  constraint enrollments_status_valid check (status in ('ACTIVE', 'TRANSFERRED', 'WITHDRAWN', 'GRADUATED')),
  constraint enrollments_withdrawal_valid check (withdrawn_on is null or enrolled_on is null or withdrawn_on >= enrolled_on)
);

create index enrollments_section_idx on public.enrollments (school_id, academic_year_id, section_id);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  subject_code text not null,
  name_th text not null,
  name_en text,
  grading_scheme text not null default 'NUMERIC_0_4',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (school_id, subject_code),
  constraint subjects_grading_scheme_lite check (grading_scheme = 'NUMERIC_0_4')
);

create table public.course_offerings (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  term_id uuid not null,
  subject_id uuid not null,
  section_id uuid not null,
  teacher_user_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (term_id, subject_id, section_id),
  foreign key (term_id, school_id)
    references public.terms(id, school_id) on delete restrict,
  foreign key (subject_id, school_id)
    references public.subjects(id, school_id) on delete restrict,
  foreign key (section_id, school_id)
    references public.sections(id, school_id) on delete restrict,
  constraint course_offerings_status_valid check (status in ('ACTIVE', 'ARCHIVED'))
);

create index course_offerings_teacher_idx
  on public.course_offerings (teacher_user_id, term_id)
  where status = 'ACTIVE';

create table public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  course_offering_id uuid not null,
  enrollment_id uuid not null,
  attendance_percentage numeric(5,2),
  status text not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, course_offering_id, school_id),
  unique (course_offering_id, enrollment_id),
  foreign key (course_offering_id, school_id)
    references public.course_offerings(id, school_id) on delete restrict,
  foreign key (enrollment_id, school_id)
    references public.enrollments(id, school_id) on delete restrict,
  constraint course_enrollments_attendance_valid check (
    attendance_percentage is null
    or attendance_percentage between 0 and 100
  ),
  constraint course_enrollments_status_valid check (status in ('ACTIVE', 'WITHDRAWN'))
);

create index course_enrollments_course_idx
  on public.course_enrollments (school_id, course_offering_id, status);

create table public.gradebooks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  course_offering_id uuid not null,
  status text not null default 'DRAFT',
  version integer not null default 0,
  correction_note text,
  submitted_at timestamptz,
  submitted_by uuid references public.profiles(id) on delete set null,
  finalized_at timestamptz,
  finalized_by uuid references public.profiles(id) on delete set null,
  locked_at timestamptz,
  locked_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (course_offering_id),
  foreign key (course_offering_id, school_id)
    references public.course_offerings(id, school_id) on delete restrict,
  constraint gradebooks_version_valid check (version >= 0),
  constraint gradebooks_status_valid check (
    status in ('DRAFT', 'SUBMITTED', 'CORRECTION_REQUESTED', 'FINALIZED', 'LOCKED')
  )
);

create table public.assessment_categories (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  course_offering_id uuid not null,
  name text not null,
  sort_order integer not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, course_offering_id, school_id),
  unique (course_offering_id, name),
  foreign key (course_offering_id, school_id)
    references public.course_offerings(id, school_id) on delete restrict,
  constraint assessment_categories_name_not_blank check (btrim(name) <> ''),
  constraint assessment_categories_sort_valid check (sort_order > 0)
);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  course_offering_id uuid not null,
  category_id uuid,
  title text not null,
  max_score numeric(10,2) not null,
  sort_order integer not null default 1,
  status text not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, course_offering_id, school_id),
  foreign key (course_offering_id, school_id)
    references public.course_offerings(id, school_id) on delete restrict,
  foreign key (category_id, course_offering_id, school_id)
    references public.assessment_categories(id, course_offering_id, school_id) on delete restrict,
  constraint assessments_title_not_blank check (btrim(title) <> ''),
  constraint assessments_max_score_valid check (max_score > 0),
  constraint assessments_sort_valid check (sort_order > 0),
  constraint assessments_status_valid check (status in ('ACTIVE', 'ARCHIVED'))
);

create index assessments_course_idx
  on public.assessments (school_id, course_offering_id, status, sort_order);

create table public.student_scores (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  course_offering_id uuid not null,
  assessment_id uuid not null,
  course_enrollment_id uuid not null,
  score numeric(10,2),
  score_status text not null default 'MISSING',
  teacher_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assessment_id, course_enrollment_id),
  foreign key (assessment_id, course_offering_id, school_id)
    references public.assessments(id, course_offering_id, school_id) on delete restrict,
  foreign key (course_enrollment_id, course_offering_id, school_id)
    references public.course_enrollments(id, course_offering_id, school_id) on delete restrict,
  constraint student_scores_status_valid check (score_status in ('SCORED', 'MISSING')),
  constraint student_scores_score_nonnegative check (score is null or score >= 0),
  constraint student_scores_status_consistent check (
    (score_status = 'SCORED' and score is not null)
    or (score_status = 'MISSING' and score is null)
  )
);

create index student_scores_enrollment_idx
  on public.student_scores (course_enrollment_id, assessment_id);

create table public.final_results (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  course_offering_id uuid not null,
  course_enrollment_id uuid not null,
  normalized_score numeric(5,2),
  grade_value numeric(2,1),
  special_result text,
  calculation_snapshot jsonb not null default '{}'::jsonb,
  calculated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_enrollment_id),
  foreign key (course_enrollment_id, course_offering_id, school_id)
    references public.course_enrollments(id, course_offering_id, school_id) on delete restrict,
  constraint final_results_score_valid check (
    normalized_score is null or normalized_score between 0 and 100
  ),
  constraint final_results_grade_valid check (
    grade_value is null or grade_value in (0, 1, 1.5, 2, 2.5, 3, 3.5, 4)
  ),
  constraint final_results_special_valid check (special_result is null or special_result in ('R', 'MS')),
  constraint final_results_display_consistent check (
    special_result is null or grade_value is null
  )
);

create table public.gradebook_status_history (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  gradebook_id uuid not null,
  from_status text,
  to_status text not null,
  note text,
  actor_user_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (gradebook_id, school_id)
    references public.gradebooks(id, school_id) on delete restrict
);

create index gradebook_status_history_gradebook_idx
  on public.gradebook_status_history (gradebook_id, created_at desc);

create table public.audit_events (
  id bigint generated always as identity primary key,
  school_id uuid,
  actor_user_id uuid,
  action text not null,
  table_name text not null,
  record_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now(),
  constraint audit_events_action_valid check (action in ('INSERT', 'UPDATE', 'DELETE'))
);

create index audit_events_school_time_idx
  on public.audit_events (school_id, created_at desc);

-- Shared timestamp maintenance.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger schools_set_updated_at before update on public.schools
for each row execute function public.set_updated_at();
create trigger memberships_set_updated_at before update on public.school_memberships
for each row execute function public.set_updated_at();
create trigger academic_years_set_updated_at before update on public.academic_years
for each row execute function public.set_updated_at();
create trigger terms_set_updated_at before update on public.terms
for each row execute function public.set_updated_at();
create trigger grade_levels_set_updated_at before update on public.grade_levels
for each row execute function public.set_updated_at();
create trigger sections_set_updated_at before update on public.sections
for each row execute function public.set_updated_at();
create trigger students_set_updated_at before update on public.students
for each row execute function public.set_updated_at();
create trigger enrollments_set_updated_at before update on public.enrollments
for each row execute function public.set_updated_at();
create trigger subjects_set_updated_at before update on public.subjects
for each row execute function public.set_updated_at();
create trigger course_offerings_set_updated_at before update on public.course_offerings
for each row execute function public.set_updated_at();
create trigger course_enrollments_set_updated_at before update on public.course_enrollments
for each row execute function public.set_updated_at();
create trigger gradebooks_set_updated_at before update on public.gradebooks
for each row execute function public.set_updated_at();
create trigger categories_set_updated_at before update on public.assessment_categories
for each row execute function public.set_updated_at();
create trigger assessments_set_updated_at before update on public.assessments
for each row execute function public.set_updated_at();
create trigger student_scores_set_updated_at before update on public.student_scores
for each row execute function public.set_updated_at();
create trigger final_results_set_updated_at before update on public.final_results
for each row execute function public.set_updated_at();

-- Create the application profile required by the Data API.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Authorization helpers avoid recursive RLS policies.
create or replace function public.has_school_role(p_school_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.school_memberships sm
    where sm.school_id = p_school_id
      and sm.user_id = (select auth.uid())
      and sm.is_active
      and sm.role = any (p_roles)
  );
$$;

create or replace function public.is_school_member(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_school_role(p_school_id, array['ADMIN', 'TEACHER']::text[]);
$$;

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
    join public.school_memberships sm
      on sm.school_id = co.school_id
     and sm.user_id = co.teacher_user_id
     and sm.role = 'TEACHER'
     and sm.is_active
    where co.id = p_course_offering_id
      and co.teacher_user_id = (select auth.uid())
  );
$$;

create or replace function public.can_edit_course(p_course_offering_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.course_offerings co
    join public.gradebooks gb on gb.course_offering_id = co.id
    where co.id = p_course_offering_id
      and co.status = 'ACTIVE'
      and gb.status in ('DRAFT', 'CORRECTION_REQUESTED')
      and (
        public.has_school_role(co.school_id, array['ADMIN']::text[])
        or public.is_course_teacher(co.id)
      )
  );
$$;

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
          join public.course_enrollments ce on ce.enrollment_id = e.id
          join public.course_offerings co on co.id = ce.course_offering_id
          where e.student_id = s.id
            and public.is_course_teacher(co.id)
        )
      )
  );
$$;

revoke all on function public.has_school_role(uuid, text[]) from public;
revoke all on function public.is_school_member(uuid) from public;
revoke all on function public.is_course_teacher(uuid) from public;
revoke all on function public.can_edit_course(uuid) from public;
revoke all on function public.can_view_student(uuid) from public;
grant execute on function public.has_school_role(uuid, text[]) to authenticated;
grant execute on function public.is_school_member(uuid) to authenticated;
grant execute on function public.is_course_teacher(uuid) to authenticated;
grant execute on function public.can_edit_course(uuid) to authenticated;
grant execute on function public.can_view_student(uuid) to authenticated;

-- Never allow the final active Admin membership to be removed or deactivated.
create or replace function public.protect_last_school_admin()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_removes_active_admin boolean;
begin
  v_removes_active_admin := old.role = 'ADMIN'
    and old.is_active
    and case
      when tg_op = 'DELETE' then true
      else new.role <> 'ADMIN'
        or not new.is_active
        or new.school_id <> old.school_id
        or new.user_id <> old.user_id
    end;

  if v_removes_active_admin and not exists (
    select 1
    from public.school_memberships sm
    where sm.school_id = old.school_id
      and sm.role = 'ADMIN'
      and sm.is_active
      and sm.user_id <> old.user_id
  ) then
    raise exception 'A school must retain at least one active Admin';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger school_memberships_protect_last_admin
before update or delete on public.school_memberships
for each row execute function public.protect_last_school_admin();

-- Validate teacher assignment and annual/course enrollment consistency.
create or replace function public.validate_course_offering_teacher()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.school_memberships sm
    where sm.school_id = new.school_id
      and sm.user_id = new.teacher_user_id
      and sm.role = 'TEACHER'
      and sm.is_active
  ) then
    raise exception 'Assigned user must be an active teacher in the school';
  end if;
  return new;
end;
$$;

create trigger course_offerings_validate_teacher
before insert or update of school_id, teacher_user_id on public.course_offerings
for each row execute function public.validate_course_offering_teacher();

create or replace function public.validate_course_enrollment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.course_offerings co
    join public.terms t on t.id = co.term_id
    join public.enrollments e on e.id = new.enrollment_id
    where co.id = new.course_offering_id
      and co.school_id = new.school_id
      and e.school_id = new.school_id
      and e.section_id = co.section_id
      and e.academic_year_id = t.academic_year_id
  ) then
    raise exception 'Course enrollment must match the offering section and academic year';
  end if;
  return new;
end;
$$;

create trigger course_enrollments_validate
before insert or update of school_id, course_offering_id, enrollment_id
on public.course_enrollments
for each row execute function public.validate_course_enrollment();

create or replace function public.validate_student_score()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_max_score numeric(10,2);
begin
  select a.max_score into v_max_score
  from public.assessments a
  where a.id = new.assessment_id
  for key share;

  if new.score is not null and new.score > v_max_score then
    raise exception 'Score cannot exceed assessment maximum';
  end if;
  return new;
end;
$$;

create trigger student_scores_validate
before insert or update of assessment_id, score on public.student_scores
for each row execute function public.validate_student_score();

create or replace function public.validate_assessment_max_score()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.student_scores ss
    where ss.assessment_id = new.id
      and ss.score > new.max_score
  ) then
    raise exception 'Assessment maximum cannot be lower than an existing score';
  end if;
  return new;
end;
$$;

create trigger assessments_validate_max_score
before update of max_score on public.assessments
for each row execute function public.validate_assessment_max_score();

create or replace function public.validate_special_result()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_attendance numeric(5,2);
begin
  if new.special_result = 'MS' then
    select ce.attendance_percentage into v_attendance
    from public.course_enrollments ce
    where ce.id = new.course_enrollment_id;

    if v_attendance is null or v_attendance >= 80 then
      raise exception 'MS requires attendance below 80 percent';
    end if;
  end if;

  if new.special_result is not null then
    new.grade_value := null;
  end if;
  return new;
end;
$$;

create trigger final_results_validate_special
before insert or update of special_result, course_enrollment_id on public.final_results
for each row execute function public.validate_special_result();

create or replace function public.revalidate_ms_attendance()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.final_results fr
    where fr.course_enrollment_id = new.id
      and fr.special_result = 'MS'
  ) and (new.attendance_percentage is null or new.attendance_percentage >= 80) then
    raise exception 'Attendance must remain below 80 percent while result is MS';
  end if;
  return new;
end;
$$;

create trigger course_enrollments_revalidate_ms_attendance
before update of attendance_percentage on public.course_enrollments
for each row execute function public.revalidate_ms_attendance();

-- Every offering receives one gradebook automatically.
create or replace function public.create_gradebook_for_offering()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gradebook_id uuid;
begin
  insert into public.gradebooks (school_id, course_offering_id)
  values (new.school_id, new.id)
  returning id into v_gradebook_id;

  insert into public.gradebook_status_history (
    school_id, gradebook_id, from_status, to_status, actor_user_id
  ) values (
    new.school_id, v_gradebook_id, null, 'DRAFT', (select auth.uid())
  );
  return new;
end;
$$;

create trigger course_offerings_create_gradebook
after insert on public.course_offerings
for each row execute function public.create_gradebook_for_offering();

-- Draft calculation. Categories are organizational only in Lite.
create view public.course_grade_calculations
with (security_invoker = true)
as
with totals as (
  select
    ce.school_id,
    ce.course_offering_id,
    ce.id as course_enrollment_id,
    sum(coalesce(ss.score, 0))::numeric(12,2) as earned_score,
    sum(a.max_score)::numeric(12,2) as available_score
  from public.course_enrollments ce
  join public.assessments a
    on a.course_offering_id = ce.course_offering_id
   and a.status = 'ACTIVE'
  left join public.student_scores ss
    on ss.assessment_id = a.id
   and ss.course_enrollment_id = ce.id
   and ss.score_status = 'SCORED'
  where ce.status = 'ACTIVE'
  group by ce.school_id, ce.course_offering_id, ce.id
), calculations as (
  select
    totals.*,
    round((earned_score / nullif(available_score, 0)) * 100, 2) as normalized_score
  from totals
)
select
  school_id,
  course_offering_id,
  course_enrollment_id,
  normalized_score,
  case
    when normalized_score is null then null
    when normalized_score >= 80 then 4.0
    when normalized_score >= 75 then 3.5
    when normalized_score >= 70 then 3.0
    when normalized_score >= 65 then 2.5
    when normalized_score >= 60 then 2.0
    when normalized_score >= 55 then 1.5
    when normalized_score >= 50 then 1.0
    else 0.0
  end::numeric(2,1) as grade_value,
  earned_score,
  available_score
from calculations;

-- Store a calculation snapshot before review/finalization.
create or replace function public.refresh_course_results(p_course_offering_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.assessments a
    where a.course_offering_id = p_course_offering_id
      and a.status = 'ACTIVE'
  ) then
    raise exception 'A gradebook requires at least one active assessment';
  end if;

  if not exists (
    select 1
    from public.course_enrollments ce
    where ce.course_offering_id = p_course_offering_id
      and ce.status = 'ACTIVE'
  ) then
    raise exception 'A gradebook requires at least one active course enrollment';
  end if;

  insert into public.final_results (
    school_id,
    course_offering_id,
    course_enrollment_id,
    normalized_score,
    grade_value,
    calculation_snapshot,
    calculated_at
  )
  select
    c.school_id,
    c.course_offering_id,
    c.course_enrollment_id,
    c.normalized_score,
    c.grade_value,
    jsonb_build_object(
      'earned_score', c.earned_score,
      'available_score', c.available_score,
      'normalized_score', c.normalized_score,
      'grade_value', c.grade_value,
      'missing_scores_count_as_zero', true
    ),
    now()
  from public.course_grade_calculations c
  where c.course_offering_id = p_course_offering_id
  on conflict (course_enrollment_id) do update
  set normalized_score = excluded.normalized_score,
      grade_value = case
        when public.final_results.special_result is null then excluded.grade_value
        else null
      end,
      calculation_snapshot = excluded.calculation_snapshot,
      calculated_at = excluded.calculated_at,
      updated_at = now();
end;
$$;

revoke all on function public.refresh_course_results(uuid) from public;

-- Teachers and Admins use this controlled entrypoint for ร / มส.
create or replace function public.set_special_result(
  p_course_enrollment_id uuid,
  p_special_result text,
  p_attendance_percentage numeric default null
)
returns public.final_results
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_course_enrollment public.course_enrollments;
  v_result public.final_results;
  v_effective_attendance numeric(5,2);
begin
  if p_special_result is not null and p_special_result not in ('R', 'MS') then
    raise exception 'Special result must be R, MS, or null';
  end if;

  select * into v_course_enrollment
  from public.course_enrollments
  where id = p_course_enrollment_id
  for update;

  if not found then
    raise exception 'Course enrollment not found';
  end if;

  if not public.can_edit_course(v_course_enrollment.course_offering_id) then
    raise exception 'Course is not editable by the current user';
  end if;

  if p_attendance_percentage is not null
     and (p_attendance_percentage < 0 or p_attendance_percentage > 100) then
    raise exception 'Attendance percentage must be between 0 and 100';
  end if;

  v_effective_attendance := coalesce(
    p_attendance_percentage,
    v_course_enrollment.attendance_percentage
  );

  if p_special_result = 'MS'
     and (v_effective_attendance is null or v_effective_attendance >= 80) then
    raise exception 'MS requires attendance below 80 percent';
  end if;

  if p_attendance_percentage is not null then
    update public.course_enrollments
    set attendance_percentage = p_attendance_percentage
    where id = p_course_enrollment_id;
  end if;

  insert into public.final_results (
    school_id, course_offering_id, course_enrollment_id, special_result
  ) values (
    v_course_enrollment.school_id,
    v_course_enrollment.course_offering_id,
    v_course_enrollment.id,
    p_special_result
  )
  on conflict (course_enrollment_id) do update
  set special_result = excluded.special_result,
      grade_value = case when excluded.special_result is null
        then public.final_results.grade_value else null end,
      updated_at = now()
  returning * into v_result;

  if p_special_result is null then
    perform public.refresh_course_results(v_course_enrollment.course_offering_id);

    select * into v_result
    from public.final_results
    where course_enrollment_id = p_course_enrollment_id;
  end if;

  return v_result;
end;
$$;

revoke all on function public.set_special_result(uuid, text, numeric) from public;
grant execute on function public.set_special_result(uuid, text, numeric) to authenticated;

-- Single controlled workflow entrypoint.
create or replace function public.transition_gradebook(
  p_course_offering_id uuid,
  p_target_status text,
  p_note text default null
)
returns public.gradebooks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gradebook public.gradebooks;
  v_old_status text;
  v_is_admin boolean;
  v_is_teacher boolean;
begin
  select * into v_gradebook
  from public.gradebooks
  where course_offering_id = p_course_offering_id
  for update;

  if not found then
    raise exception 'Gradebook not found';
  end if;

  v_old_status := v_gradebook.status;
  v_is_admin := public.has_school_role(v_gradebook.school_id, array['ADMIN']::text[]);
  v_is_teacher := public.is_course_teacher(p_course_offering_id);

  if p_target_status = 'SUBMITTED'
     and v_old_status in ('DRAFT', 'CORRECTION_REQUESTED')
     and v_is_teacher then
    perform public.refresh_course_results(p_course_offering_id);
    update public.gradebooks
    set status = 'SUBMITTED',
        version = version + 1,
        correction_note = null,
        submitted_at = now(),
        submitted_by = (select auth.uid())
    where id = v_gradebook.id
    returning * into v_gradebook;

  elsif p_target_status = 'CORRECTION_REQUESTED'
        and v_old_status = 'SUBMITTED'
        and v_is_admin then
    if p_note is null or btrim(p_note) = '' then
      raise exception 'A correction request requires a note';
    end if;
    update public.gradebooks
    set status = 'CORRECTION_REQUESTED',
        correction_note = p_note
    where id = v_gradebook.id
    returning * into v_gradebook;

  elsif p_target_status = 'FINALIZED'
        and v_old_status = 'SUBMITTED'
        and v_is_admin then
    perform public.refresh_course_results(p_course_offering_id);
    update public.gradebooks
    set status = 'FINALIZED',
        finalized_at = now(),
        finalized_by = (select auth.uid())
    where id = v_gradebook.id
    returning * into v_gradebook;

  elsif p_target_status = 'LOCKED'
        and v_old_status = 'FINALIZED'
        and v_is_admin then
    update public.gradebooks
    set status = 'LOCKED',
        locked_at = now(),
        locked_by = (select auth.uid())
    where id = v_gradebook.id
    returning * into v_gradebook;

  elsif p_target_status = 'CORRECTION_REQUESTED'
        and v_old_status = 'LOCKED'
        and v_is_admin then
    if p_note is null or btrim(p_note) = '' then
      raise exception 'Unlocking for revision requires a note';
    end if;
    update public.gradebooks
    set status = 'CORRECTION_REQUESTED',
        correction_note = p_note,
        locked_at = null,
        locked_by = null
    where id = v_gradebook.id
    returning * into v_gradebook;

  else
    raise exception 'Invalid or unauthorized gradebook transition from % to %',
      v_old_status, p_target_status;
  end if;

  insert into public.gradebook_status_history (
    school_id, gradebook_id, from_status, to_status, note, actor_user_id
  ) values (
    v_gradebook.school_id,
    v_gradebook.id,
    v_old_status,
    v_gradebook.status,
    p_note,
    (select auth.uid())
  );

  return v_gradebook;
end;
$$;

revoke all on function public.transition_gradebook(uuid, text, text) from public;
grant execute on function public.transition_gradebook(uuid, text, text) to authenticated;

-- Technical audit evidence.
create or replace function public.write_audit_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_row jsonb;
  v_school_id uuid;
  v_record_id uuid;
begin
  v_old := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end;
  v_new := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end;
  v_row := coalesce(v_new, v_old);
  v_school_id := nullif(v_row ->> 'school_id', '')::uuid;
  v_record_id := nullif(v_row ->> 'id', '')::uuid;

  if tg_table_name = 'schools' then
    v_school_id := v_record_id;
  end if;

  insert into public.audit_events (
    school_id, actor_user_id, action, table_name, record_id, old_data, new_data
  ) values (
    v_school_id,
    (select auth.uid()),
    tg_op,
    tg_table_name,
    v_record_id,
    v_old,
    v_new
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger audit_schools after insert or update or delete on public.schools
for each row execute function public.write_audit_event();
create trigger audit_school_memberships after insert or update or delete on public.school_memberships
for each row execute function public.write_audit_event();
create trigger audit_academic_years after insert or update or delete on public.academic_years
for each row execute function public.write_audit_event();
create trigger audit_terms after insert or update or delete on public.terms
for each row execute function public.write_audit_event();
create trigger audit_grade_levels after insert or update or delete on public.grade_levels
for each row execute function public.write_audit_event();
create trigger audit_sections after insert or update or delete on public.sections
for each row execute function public.write_audit_event();
create trigger audit_students after insert or update or delete on public.students
for each row execute function public.write_audit_event();
create trigger audit_enrollments after insert or update or delete on public.enrollments
for each row execute function public.write_audit_event();
create trigger audit_subjects after insert or update or delete on public.subjects
for each row execute function public.write_audit_event();
create trigger audit_course_offerings after insert or update or delete on public.course_offerings
for each row execute function public.write_audit_event();
create trigger audit_course_enrollments after insert or update or delete on public.course_enrollments
for each row execute function public.write_audit_event();
create trigger audit_gradebooks after insert or update or delete on public.gradebooks
for each row execute function public.write_audit_event();
create trigger audit_assessment_categories after insert or update or delete on public.assessment_categories
for each row execute function public.write_audit_event();
create trigger audit_assessments after insert or update or delete on public.assessments
for each row execute function public.write_audit_event();
create trigger audit_student_scores after insert or update or delete on public.student_scores
for each row execute function public.write_audit_event();
create trigger audit_final_results after insert or update or delete on public.final_results
for each row execute function public.write_audit_event();

-- RLS is mandatory for every Data API table.
alter table public.profiles enable row level security;
alter table public.schools enable row level security;
alter table public.school_memberships enable row level security;
alter table public.academic_years enable row level security;
alter table public.terms enable row level security;
alter table public.grade_levels enable row level security;
alter table public.sections enable row level security;
alter table public.students enable row level security;
alter table public.enrollments enable row level security;
alter table public.subjects enable row level security;
alter table public.course_offerings enable row level security;
alter table public.course_enrollments enable row level security;
alter table public.gradebooks enable row level security;
alter table public.assessment_categories enable row level security;
alter table public.assessments enable row level security;
alter table public.student_scores enable row level security;
alter table public.final_results enable row level security;
alter table public.gradebook_status_history enable row level security;
alter table public.audit_events enable row level security;

-- Profiles and memberships.
create policy profiles_select_shared_school on public.profiles
for select to authenticated
using (
  id = (select auth.uid())
  or exists (
    select 1
    from public.school_memberships mine
    join public.school_memberships theirs on theirs.school_id = mine.school_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = profiles.id
      and mine.is_active
      and theirs.is_active
  )
);

create policy profiles_update_self_or_admin on public.profiles
for update to authenticated
using (
  id = (select auth.uid())
  or exists (
    select 1
    from public.school_memberships target
    where target.user_id = profiles.id
      and target.is_active
      and public.has_school_role(target.school_id, array['ADMIN']::text[])
  )
)
with check (true);

create policy schools_select_member on public.schools
for select to authenticated using (public.is_school_member(id));
create policy schools_update_admin on public.schools
for update to authenticated
using (public.has_school_role(id, array['ADMIN']::text[]))
with check (public.has_school_role(id, array['ADMIN']::text[]));

create policy memberships_select_member on public.school_memberships
for select to authenticated using (public.is_school_member(school_id));
create policy memberships_admin_all on public.school_memberships
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

-- School master tables: members read; Admin writes.
create policy academic_years_select_member on public.academic_years
for select to authenticated using (public.is_school_member(school_id));
create policy academic_years_admin_all on public.academic_years
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy terms_select_member on public.terms
for select to authenticated using (public.is_school_member(school_id));
create policy terms_admin_all on public.terms
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy grade_levels_select_member on public.grade_levels
for select to authenticated using (public.is_school_member(school_id));
create policy grade_levels_admin_all on public.grade_levels
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy sections_select_member on public.sections
for select to authenticated using (public.is_school_member(school_id));
create policy sections_admin_all on public.sections
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy subjects_select_member on public.subjects
for select to authenticated using (public.is_school_member(school_id));
create policy subjects_admin_all on public.subjects
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

-- Student data is limited to Admin or teachers of an enrolled course.
create policy students_select_authorized on public.students
for select to authenticated using (public.can_view_student(id));
create policy students_admin_all on public.students
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy enrollments_select_authorized on public.enrollments
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or exists (
    select 1
    from public.course_enrollments ce
    join public.course_offerings co on co.id = ce.course_offering_id
    where ce.enrollment_id = enrollments.id
      and public.is_course_teacher(co.id)
  )
);
create policy enrollments_admin_all on public.enrollments
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy course_offerings_select_authorized on public.course_offerings
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or public.is_course_teacher(id)
);
create policy course_offerings_admin_all on public.course_offerings
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy course_enrollments_select_authorized on public.course_enrollments
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or public.is_course_teacher(course_offering_id)
);
create policy course_enrollments_admin_all on public.course_enrollments
for all to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  and public.can_edit_course(course_offering_id)
)
with check (
  public.has_school_role(school_id, array['ADMIN']::text[])
  and public.can_edit_course(course_offering_id)
);

create policy gradebooks_select_authorized on public.gradebooks
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or public.is_course_teacher(course_offering_id)
);

-- Gradebook contents: assigned teacher or Admin, but only while editable.
create policy categories_select_authorized on public.assessment_categories
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or public.is_course_teacher(course_offering_id)
);
create policy categories_edit_authorized on public.assessment_categories
for all to authenticated
using (public.can_edit_course(course_offering_id))
with check (public.can_edit_course(course_offering_id));

create policy assessments_select_authorized on public.assessments
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or public.is_course_teacher(course_offering_id)
);
create policy assessments_edit_authorized on public.assessments
for all to authenticated
using (public.can_edit_course(course_offering_id))
with check (public.can_edit_course(course_offering_id));

create policy student_scores_select_authorized on public.student_scores
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or public.is_course_teacher(course_offering_id)
);
create policy student_scores_edit_authorized on public.student_scores
for all to authenticated
using (public.can_edit_course(course_offering_id))
with check (public.can_edit_course(course_offering_id));

create policy final_results_select_authorized on public.final_results
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or public.is_course_teacher(course_offering_id)
);
create policy status_history_select_authorized on public.gradebook_status_history
for select to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  or exists (
    select 1 from public.gradebooks gb
    where gb.id = gradebook_status_history.gradebook_id
      and public.is_course_teacher(gb.course_offering_id)
  )
);

create policy audit_events_select_admin on public.audit_events
for select to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

-- Explicit Data API privileges. RLS remains the final row-level gate.
revoke all on table public.profiles from anon;
revoke all on table public.schools from anon;
revoke all on table public.school_memberships from anon;
revoke all on table public.academic_years from anon;
revoke all on table public.terms from anon;
revoke all on table public.grade_levels from anon;
revoke all on table public.sections from anon;
revoke all on table public.students from anon;
revoke all on table public.enrollments from anon;
revoke all on table public.subjects from anon;
revoke all on table public.course_offerings from anon;
revoke all on table public.course_enrollments from anon;
revoke all on table public.gradebooks from anon;
revoke all on table public.assessment_categories from anon;
revoke all on table public.assessments from anon;
revoke all on table public.student_scores from anon;
revoke all on table public.final_results from anon;
revoke all on table public.gradebook_status_history from anon;
revoke all on table public.audit_events from anon;
revoke all on table public.course_grade_calculations from anon;

grant select on public.profiles, public.schools, public.school_memberships,
  public.academic_years, public.terms, public.grade_levels, public.sections,
  public.students, public.enrollments, public.subjects, public.course_offerings,
  public.course_enrollments, public.gradebooks, public.assessment_categories,
  public.assessments, public.student_scores, public.final_results,
  public.gradebook_status_history, public.audit_events,
  public.course_grade_calculations
to authenticated;

grant insert, update, delete on public.school_memberships, public.academic_years,
  public.terms, public.grade_levels, public.sections, public.students,
  public.enrollments, public.subjects, public.course_offerings,
  public.course_enrollments, public.assessment_categories, public.assessments,
  public.student_scores
to authenticated;

grant update (display_name, first_name, last_name) on public.profiles to authenticated;
grant update (code, name_th, name_en, is_active) on public.schools to authenticated;

commit;
