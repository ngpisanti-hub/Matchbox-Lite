-- A section is a yearly class group, not a permanent grade-level label.

begin;

alter table public.sections
  drop constraint sections_school_id_code_key,
  add column academic_year_id uuid not null,
  add constraint sections_academic_year_school_fkey
    foreign key (academic_year_id, school_id)
    references public.academic_years(id, school_id) on delete restrict,
  add constraint sections_year_code_unique
    unique (school_id, academic_year_id, code);

create index sections_academic_year_idx
  on public.sections (school_id, academic_year_id, grade_level_id);

create function public.validate_course_offering_academic_year()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  term_year_id uuid;
  section_year_id uuid;
begin
  select academic_year_id into term_year_id
  from public.terms
  where id = new.term_id and school_id = new.school_id;

  select academic_year_id into section_year_id
  from public.sections
  where id = new.section_id and school_id = new.school_id;

  if term_year_id is null or section_year_id is null or term_year_id <> section_year_id then
    raise exception 'Course offering term and section must belong to the same academic year';
  end if;

  return new;
end;
$$;

create trigger course_offerings_validate_academic_year
before insert or update on public.course_offerings
for each row execute function public.validate_course_offering_academic_year();

revoke all on function public.validate_course_offering_academic_year()
from public, anon, authenticated;

commit;
