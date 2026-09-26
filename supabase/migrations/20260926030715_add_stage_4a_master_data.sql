-- Matchbox Lite — Stage 4A academic master data additions

begin;

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  teacher_code text not null,
  title_th text,
  first_name_th text not null,
  last_name_th text not null,
  display_name text,
  profile_id uuid references public.profiles(id) on delete restrict,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, school_id),
  unique (school_id, teacher_code),
  constraint teachers_code_not_blank check (btrim(teacher_code) <> ''),
  constraint teachers_first_name_not_blank check (btrim(first_name_th) <> ''),
  constraint teachers_last_name_not_blank check (btrim(last_name_th) <> '')
);

create unique index teachers_profile_unique
  on public.teachers (profile_id)
  where profile_id is not null;

create index teachers_school_status_idx
  on public.teachers (school_id, is_active, teacher_code);

alter table public.students
  add column gender text,
  add constraint students_gender_valid
    check (gender is null or gender in ('MALE', 'FEMALE', 'OTHER'));

create trigger teachers_set_updated_at before update on public.teachers
for each row execute function public.set_updated_at();

create trigger audit_teachers after insert or update or delete on public.teachers
for each row execute function public.write_audit_event();

create function public.protect_student_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.student_code is distinct from old.student_code then
    raise exception 'Student code is permanent and cannot be changed';
  end if;
  return new;
end;
$$;

create trigger students_protect_code before update on public.students
for each row execute function public.protect_student_code();

create function public.validate_term_within_year()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  year_start date;
  year_end date;
begin
  select start_date, end_date
    into year_start, year_end
  from public.academic_years
  where id = new.academic_year_id
    and school_id = new.school_id;

  if year_start is null or new.start_date < year_start or new.end_date > year_end then
    raise exception 'Term dates must fall within the academic year';
  end if;

  return new;
end;
$$;

create trigger terms_validate_year_dates
before insert or update on public.terms
for each row execute function public.validate_term_within_year();

alter table public.teachers enable row level security;

create policy teachers_select_member on public.teachers
for select to authenticated
using (public.is_school_member(school_id));

create policy teachers_admin_all on public.teachers
for all to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

revoke all on table public.teachers from anon;
grant select, insert, update, delete on table public.teachers to authenticated;

revoke all on function public.protect_student_code() from public, anon, authenticated;
revoke all on function public.validate_term_within_year() from public, anon, authenticated;

commit;
