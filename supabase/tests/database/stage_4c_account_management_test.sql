begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(19);

insert into auth.users (id, email)
values
  ('04c00000-0000-0000-0000-000000000001', 'stage4c-admin@matchbox.test'),
  ('04c00000-0000-0000-0000-000000000002', 'stage4c-second-admin@matchbox.test'),
  ('04c00000-0000-0000-0000-000000000003', 'stage4c-user@matchbox.test'),
  ('04c00000-0000-0000-0000-000000000004', 'stage4c-other@matchbox.test');

insert into public.schools (id, code, name_th)
values ('14c00000-0000-0000-0000-000000000001', 'S4C', 'โรงเรียน Stage 4C');

insert into public.school_memberships (school_id, user_id, role)
values
  ('14c00000-0000-0000-0000-000000000001', '04c00000-0000-0000-0000-000000000001', 'ADMIN'),
  ('14c00000-0000-0000-0000-000000000001', '04c00000-0000-0000-0000-000000000002', 'ADMIN');

insert into public.teachers (id, school_id, teacher_code, first_name_th, last_name_th)
values
  ('44c00000-0000-0000-0000-000000000001', '14c00000-0000-0000-0000-000000000001', 'T4C01', 'ครู', 'หนึ่ง'),
  ('44c00000-0000-0000-0000-000000000002', '14c00000-0000-0000-0000-000000000001', 'T4C02', 'ครู', 'สอง'),
  ('44c00000-0000-0000-0000-000000000003', '14c00000-0000-0000-0000-000000000001', 'T4C03', 'ครู', 'สาม');

select has_table('public', 'account_admin_events', 'account administration audit table exists');
select ok((select relrowsecurity from pg_class where oid = 'public.account_admin_events'::regclass), 'account audit table has RLS enabled');
select ok(not has_table_privilege('anon', 'public.account_admin_events', 'SELECT'), 'anonymous users cannot read account audit history');
select ok(not has_function_privilege('authenticated', 'public.apply_account_configuration(uuid,uuid,text[],uuid[],boolean,text,uuid,text,text,jsonb)', 'EXECUTE'), 'authenticated users cannot call the privileged account RPC');
select ok(has_function_privilege('service_role', 'public.apply_account_configuration(uuid,uuid,text[],uuid[],boolean,text,uuid,text,text,jsonb)', 'EXECUTE'), 'service role can call the account RPC');

set local role service_role;
select lives_ok(
  $$select public.apply_account_configuration(
    '14c00000-0000-0000-0000-000000000001',
    '04c00000-0000-0000-0000-000000000003',
    array['ADMIN','TEACHER'],
    array['44c00000-0000-0000-0000-000000000001','44c00000-0000-0000-0000-000000000002']::uuid[],
    true,
    'ผู้ใช้ Stage 4C',
    '04c00000-0000-0000-0000-000000000001',
    'LINK_EXISTING',
    'stage4c-user@matchbox.test',
    '{}'::jsonb
  )$$,
  'service workflow assigns dual roles and multiple teacher records atomically'
);
reset role;

select is((select count(*) from public.school_memberships where user_id = '04c00000-0000-0000-0000-000000000003' and is_active), 2::bigint, 'one account can hold ADMIN and TEACHER roles');
select is((select count(*) from public.teachers where profile_id = '04c00000-0000-0000-0000-000000000003'), 2::bigint, 'one account can link to multiple teacher records');
select is((select display_name from public.profiles where id = '04c00000-0000-0000-0000-000000000003'), 'ผู้ใช้ Stage 4C', 'profile display name is updated');
select is((select count(*) from public.account_admin_events where target_user_id = '04c00000-0000-0000-0000-000000000003'), 1::bigint, 'account change is audited');
select is((select id from public.teachers where teacher_code = 'T4C01'), '44c00000-0000-0000-0000-000000000001'::uuid, 'teacher stable ID is preserved when linked');

set local role service_role;
select lives_ok(
  $$select public.apply_account_configuration(
    '14c00000-0000-0000-0000-000000000001',
    '04c00000-0000-0000-0000-000000000004',
    array['ADMIN'],
    array[]::uuid[],
    true,
    'ผู้ดูแลที่ไม่มีข้อมูลครู',
    '04c00000-0000-0000-0000-000000000001',
    'LINK_EXISTING',
    'stage4c-other@matchbox.test',
    '{}'::jsonb
  )$$,
  'an ADMIN account can exist without a teacher record'
);
select throws_ok(
  $$select public.apply_account_configuration(
    '14c00000-0000-0000-0000-000000000001',
    '04c00000-0000-0000-0000-000000000004',
    array['TEACHER'],
    array['44c00000-0000-0000-0000-000000000001']::uuid[],
    true,
    'บัญชีอื่น',
    '04c00000-0000-0000-0000-000000000001',
    'UPDATE',
    'stage4c-other@matchbox.test',
    '{}'::jsonb
  )$$,
  'P0001', null, 'a teacher record cannot be taken from another account'
);
select lives_ok(
  $$select public.apply_account_configuration(
    '14c00000-0000-0000-0000-000000000001',
    '04c00000-0000-0000-0000-000000000003',
    array['ADMIN','TEACHER'],
    array['44c00000-0000-0000-0000-000000000001','44c00000-0000-0000-0000-000000000002']::uuid[],
    false,
    'ผู้ใช้ Stage 4C',
    '04c00000-0000-0000-0000-000000000001',
    'DISABLE',
    'stage4c-user@matchbox.test',
    '{}'::jsonb
  )$$,
  'account can be disabled while retaining role and teacher history'
);
reset role;

select is((select count(*) from public.school_memberships where user_id = '04c00000-0000-0000-0000-000000000003' and is_active), 0::bigint, 'disabled account has no active roles');
select is((select count(*) from public.teachers where profile_id = '04c00000-0000-0000-0000-000000000003' and is_active), 0::bigint, 'linked teacher records are safely deactivated');

set local role authenticated;
select set_config('request.jwt.claim.sub', '04c00000-0000-0000-0000-000000000003', true);
select is((select count(*) from public.schools), 0::bigint, 'disabled account immediately loses database access');
select is((select count(*) from public.account_admin_events), 0::bigint, 'Teacher or disabled account cannot read account audit history');
reset role;

update public.school_memberships
set is_active = false
where school_id = '14c00000-0000-0000-0000-000000000001'
  and user_id in (
    '04c00000-0000-0000-0000-000000000002',
    '04c00000-0000-0000-0000-000000000004'
  )
  and role = 'ADMIN';

set local role service_role;
select throws_ok(
  $$select public.apply_account_configuration(
    '14c00000-0000-0000-0000-000000000001',
    '04c00000-0000-0000-0000-000000000001',
    array['ADMIN'],
    array[]::uuid[],
    false,
    'ผู้ดูแลหลัก',
    '04c00000-0000-0000-0000-000000000002',
    'DISABLE',
    'stage4c-admin@matchbox.test',
    '{}'::jsonb
  )$$,
  'P0001', null, 'the final active ADMIN cannot be disabled'
);
reset role;

select * from finish();
rollback;
