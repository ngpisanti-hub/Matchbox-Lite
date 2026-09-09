begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(4);

select is(
  (
    select count(*)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and has_function_privilege('anon', p.oid, 'EXECUTE')
  ),
  0::bigint,
  'anonymous users cannot execute public application functions'
);

select is(
  (
    select count(*)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prorettype = 'trigger'::regtype
      and has_function_privilege('authenticated', p.oid, 'EXECUTE')
  ),
  0::bigint,
  'signed-in users cannot execute trigger functions directly'
);

select is(
  (
    select count(*)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'refresh_course_results'
      and has_function_privilege('authenticated', p.oid, 'EXECUTE')
  ),
  0::bigint,
  'signed-in users cannot execute the internal result refresh directly'
);

select is(
  (
    select count(*)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'has_school_role',
        'is_school_member',
        'is_course_teacher',
        'can_edit_course',
        'can_view_student',
        'set_special_result',
        'transition_gradebook'
      )
      and has_function_privilege('authenticated', p.oid, 'EXECUTE')
  ),
  7::bigint,
  'signed-in users retain only the intended authorization and workflow functions'
);

select * from finish();
rollback;
