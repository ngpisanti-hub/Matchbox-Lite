-- Matchbox Lite — Stage 4C account administration

begin;

-- One sign-in account may represent more than one teacher master record.
drop index if exists public.teachers_profile_unique;

create index if not exists teachers_profile_idx
  on public.teachers (profile_id)
  where profile_id is not null;

-- Authentication operations are not table mutations, so record them explicitly.
create table public.account_admin_events (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete restrict,
  actor_user_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_email text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint account_admin_events_action_valid check (
    action in (
      'INVITE',
      'LINK_EXISTING',
      'UPDATE',
      'DISABLE',
      'ENABLE',
      'RESEND_INVITE',
      'SEND_PASSWORD_RESET'
    )
  )
);

create index account_admin_events_school_time_idx
  on public.account_admin_events (school_id, created_at desc);

alter table public.account_admin_events enable row level security;

create policy account_admin_events_select_admin
on public.account_admin_events
for select to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

revoke all on table public.account_admin_events from public, anon, authenticated;
grant select on table public.account_admin_events to authenticated;
grant all on table public.account_admin_events to service_role;
grant usage, select on sequence public.account_admin_events_id_seq to service_role;

-- The Edge Function is the only caller. This keeps membership, teacher-link,
-- profile, and audit changes in one database transaction.
create or replace function public.apply_account_configuration(
  p_school_id uuid,
  p_target_user_id uuid,
  p_roles text[],
  p_teacher_ids uuid[],
  p_is_active boolean,
  p_display_name text,
  p_actor_user_id uuid,
  p_action text,
  p_target_email text default null,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_roles text[] := coalesce(p_roles, array[]::text[]);
  v_teacher_ids uuid[] := coalesce(p_teacher_ids, array[]::uuid[]);
begin
  if not exists (
    select 1
    from public.school_memberships sm
    where sm.school_id = p_school_id
      and sm.user_id = p_actor_user_id
      and sm.role = 'ADMIN'
      and sm.is_active
  ) then
    raise exception 'Only an active school Admin can manage accounts';
  end if;

  if not exists (select 1 from public.profiles p where p.id = p_target_user_id) then
    raise exception 'Target account profile does not exist';
  end if;

  if cardinality(v_roles) = 0
     or exists (
       select 1 from unnest(v_roles) as requested_role
       where requested_role not in ('ADMIN', 'TEACHER')
     ) then
    raise exception 'At least one valid account role is required';
  end if;

  if 'TEACHER' = any(v_roles) and cardinality(v_teacher_ids) = 0 then
    raise exception 'A Teacher account must link to at least one teacher record';
  end if;

  if not ('TEACHER' = any(v_roles)) and cardinality(v_teacher_ids) > 0 then
    raise exception 'Teacher records require the Teacher role';
  end if;

  if cardinality(v_teacher_ids) <> (
    select count(distinct teacher_id)::integer from unnest(v_teacher_ids) as teacher_id
  ) then
    raise exception 'Teacher links must not contain duplicates';
  end if;

  if exists (
    select 1
    from unnest(v_teacher_ids) as requested_teacher_id
    left join public.teachers t
      on t.id = requested_teacher_id
     and t.school_id = p_school_id
    where t.id is null
       or (t.profile_id is not null and t.profile_id <> p_target_user_id)
  ) then
    raise exception 'A selected teacher is unavailable or linked to another account';
  end if;

  update public.profiles
  set display_name = btrim(p_display_name)
  where id = p_target_user_id;

  update public.school_memberships
  set is_active = false
  where school_id = p_school_id
    and user_id = p_target_user_id
    and not (role = any(v_roles));

  insert into public.school_memberships (school_id, user_id, role, is_active)
  select p_school_id, p_target_user_id, requested_role, p_is_active
  from unnest(v_roles) as requested_role
  on conflict (school_id, user_id, role) do update
  set is_active = excluded.is_active;

  update public.teachers
  set profile_id = null
  where school_id = p_school_id
    and profile_id = p_target_user_id
    and not (id = any(v_teacher_ids));

  update public.teachers
  set profile_id = p_target_user_id,
      is_active = p_is_active
  where school_id = p_school_id
    and id = any(v_teacher_ids);

  insert into public.account_admin_events (
    school_id,
    actor_user_id,
    target_user_id,
    action,
    target_email,
    details
  ) values (
    p_school_id,
    p_actor_user_id,
    p_target_user_id,
    p_action,
    lower(nullif(btrim(p_target_email), '')),
    coalesce(p_details, '{}'::jsonb)
  );
end;
$$;

revoke all on function public.apply_account_configuration(
  uuid, uuid, text[], uuid[], boolean, text, uuid, text, text, jsonb
) from public, anon, authenticated;
grant execute on function public.apply_account_configuration(
  uuid, uuid, text[], uuid[], boolean, text, uuid, text, text, jsonb
) to service_role;

commit;
