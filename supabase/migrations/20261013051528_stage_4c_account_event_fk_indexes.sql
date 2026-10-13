-- Cover account audit foreign keys for profile lifecycle checks and joins.

create index account_admin_events_actor_idx
  on public.account_admin_events (actor_user_id)
  where actor_user_id is not null;

create index account_admin_events_target_idx
  on public.account_admin_events (target_user_id)
  where target_user_id is not null;
