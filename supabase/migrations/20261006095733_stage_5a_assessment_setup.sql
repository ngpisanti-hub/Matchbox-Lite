-- Matchbox Lite — Stage 5A assessment setup

begin;

alter table public.assessment_categories
  add column weight_percent numeric(5,2);

update public.assessment_categories
set weight_percent = 100
where weight_percent is null;

alter table public.assessment_categories
  alter column weight_percent set not null,
  add constraint assessment_categories_weight_valid
    check (weight_percent > 0 and weight_percent <= 100);

alter table public.assessments
  add column assessment_date date;

update public.assessments
set assessment_date = created_at::date
where assessment_date is null;

alter table public.assessments
  alter column assessment_date set not null,
  alter column status set default 'DRAFT',
  drop constraint assessments_status_valid,
  add constraint assessments_status_valid
    check (status in ('DRAFT', 'ACTIVE', 'ARCHIVED'));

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

  if v_term_start is null
     or new.assessment_date < v_term_start
     or new.assessment_date > v_term_end then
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
        select coalesce(sum(ac.weight_percent), 0)
          into v_weight_total
        from public.assessment_categories ac
        where ac.course_offering_id = new.course_offering_id
          and ac.school_id = new.school_id
          and ac.is_active;

        if v_weight_total <> 100 then
          raise exception 'Active category weights must total exactly 100 percent';
        end if;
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

drop trigger assessments_validate_max_score on public.assessments;
drop function public.validate_assessment_max_score();

create trigger assessments_validate_setup
before insert or update on public.assessments
for each row execute function public.validate_assessment_setup();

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

  if new.weight_percent is distinct from old.weight_percent and exists (
    select 1
    from public.assessments a
    join public.student_scores ss on ss.assessment_id = a.id
    where a.category_id = old.id
  ) then
    raise exception 'Category weights cannot change after scores exist';
  end if;

  return new;
end;
$$;

create trigger assessment_categories_protect_structure
before update or delete on public.assessment_categories
for each row execute function public.protect_assessment_category();

revoke all on function public.validate_assessment_setup() from public, anon, authenticated;
revoke all on function public.protect_assessment_category() from public, anon, authenticated;

commit;
