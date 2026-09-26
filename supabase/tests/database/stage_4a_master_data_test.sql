begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(40);

insert into auth.users (id, email)
values
  ('04000000-0000-0000-0000-000000000001', 'stage4a-admin@matchbox.test'),
  ('04000000-0000-0000-0000-000000000002', 'stage4a-teacher@matchbox.test'),
  ('04000000-0000-0000-0000-000000000003', 'stage4a-outsider@matchbox.test');

insert into public.schools (id, code, name_th)
values
  ('14000000-0000-0000-0000-000000000001', 'S4A', 'โรงเรียน Stage 4A'),
  ('14000000-0000-0000-0000-000000000002', 'S4B', 'โรงเรียนอื่น');

insert into public.school_memberships (school_id, user_id, role)
values
  ('14000000-0000-0000-0000-000000000001', '04000000-0000-0000-0000-000000000001', 'ADMIN'),
  ('14000000-0000-0000-0000-000000000001', '04000000-0000-0000-0000-000000000002', 'TEACHER');

insert into public.academic_years (id, school_id, name, start_date, end_date)
values ('24000000-0000-0000-0000-000000000001', '14000000-0000-0000-0000-000000000001', '2570', '2027-05-01', '2028-03-31');

insert into public.students (id, school_id, student_code, first_name_th, last_name_th, gender)
values ('64000000-0000-0000-0000-000000000001', '14000000-0000-0000-0000-000000000001', 'S4A001', 'นักเรียน', 'ทดสอบ', 'FEMALE');

insert into public.grade_levels (id, school_id, code, name_th, sort_order)
values ('44000000-0000-0000-0000-000000000001', '14000000-0000-0000-0000-000000000001', 'G7', 'มัธยมศึกษาปีที่ 1', 1);

select has_table('public', 'teachers', 'teachers master table exists');
select ok((select relrowsecurity from pg_class where oid = 'public.teachers'::regclass), 'teachers has RLS enabled');
select ok(not has_table_privilege('anon', 'public.teachers', 'SELECT'), 'anonymous role has no teacher access');
select lives_ok(
  $$insert into public.terms (school_id, academic_year_id, name, term_number, start_date, end_date)
    values ('14000000-0000-0000-0000-000000000001', '24000000-0000-0000-0000-000000000001', 'ภาคเรียนที่ 1', 1, '2027-05-01', '2027-10-15')$$,
  'term within academic-year dates is accepted'
);
select throws_ok(
  $$insert into public.terms (school_id, academic_year_id, name, term_number, start_date, end_date)
    values ('14000000-0000-0000-0000-000000000001', '24000000-0000-0000-0000-000000000001', 'ภาคเรียนเกินช่วง', 2, '2027-04-01', '2027-10-15')$$,
  'P0001', null, 'term outside academic-year dates is rejected'
);
select throws_ok(
  $$update public.students set student_code = 'CHANGED' where id = '64000000-0000-0000-0000-000000000001'$$,
  'P0001', null, 'permanent student code cannot be changed'
);
select throws_ok(
  $$update public.students set gender = 'INVALID' where id = '64000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'invalid student gender is rejected'
);
select lives_ok(
  $$insert into public.sections (school_id, academic_year_id, grade_level_id, code, name_th)
    values ('14000000-0000-0000-0000-000000000001', '24000000-0000-0000-0000-000000000001', '44000000-0000-0000-0000-000000000001', 'G7-1', 'ม.1/1')$$,
  'Admin setup data can create a section for an academic year'
);
select throws_ok(
  $$insert into public.sections (school_id, academic_year_id, grade_level_id, code, name_th)
    values ('14000000-0000-0000-0000-000000000001', '24000000-0000-0000-0000-000000000001', '44000000-0000-0000-0000-000000000001', 'G7-1', 'ห้องซ้ำ')$$,
  '23505', null, 'section code is unique within an academic year'
);
select col_type_is('public', 'academic_years', 'id', 'uuid', 'academic years use stable UUID IDs');
select col_type_is('public', 'terms', 'id', 'uuid', 'terms use stable UUID IDs');
select col_type_is('public', 'grade_levels', 'id', 'uuid', 'grade levels use stable UUID IDs');
select col_type_is('public', 'sections', 'id', 'uuid', 'sections use stable UUID IDs');
select col_type_is('public', 'subjects', 'id', 'uuid', 'subjects use stable UUID IDs');
select col_type_is('public', 'teachers', 'id', 'uuid', 'teachers use stable UUID IDs');
select col_type_is('public', 'students', 'id', 'uuid', 'students use stable UUID IDs');
select throws_ok(
  $$delete from public.academic_years where id = '24000000-0000-0000-0000-000000000001'$$,
  '23503', null, 'referenced academic years cannot be destroyed'
);
select throws_ok(
  $$delete from public.grade_levels where id = '44000000-0000-0000-0000-000000000001'$$,
  '23503', null, 'referenced grade levels cannot be destroyed'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '04000000-0000-0000-0000-000000000001', true);
select lives_ok(
  $$insert into public.academic_years (id, school_id, name, start_date, end_date)
    values ('24000000-0000-0000-0000-000000000010', '14000000-0000-0000-0000-000000000001', '2580', '2037-05-01', '2038-03-31')$$,
  'Admin can create an academic year'
);
select lives_ok(
  $$insert into public.terms (school_id, academic_year_id, name, term_number, start_date, end_date)
    values ('14000000-0000-0000-0000-000000000001', '24000000-0000-0000-0000-000000000010', 'ภาคเรียนที่ 1', 1, '2037-05-01', '2037-10-15')$$,
  'Admin can create a term'
);
select lives_ok(
  $$insert into public.grade_levels (id, school_id, code, name_th, sort_order)
    values ('44000000-0000-0000-0000-000000000010', '14000000-0000-0000-0000-000000000001', 'G8', 'มัธยมศึกษาปีที่ 2', 2)$$,
  'Admin can create a grade level'
);
select lives_ok(
  $$insert into public.sections (school_id, academic_year_id, grade_level_id, code, name_th)
    values ('14000000-0000-0000-0000-000000000001', '24000000-0000-0000-0000-000000000010', '44000000-0000-0000-0000-000000000010', 'G8-1', 'ม.2/1')$$,
  'Admin can create a year-scoped section'
);
select lives_ok(
  $$insert into public.subjects (school_id, subject_code, name_th)
    values ('14000000-0000-0000-0000-000000000001', 'S4A101', 'วิชาทดสอบ')$$,
  'Admin can create a subject'
);
select lives_ok(
  $$insert into public.students (school_id, student_code, first_name_th, last_name_th)
    values ('14000000-0000-0000-0000-000000000001', 'S4A002', 'นักเรียน', 'สอง')$$,
  'Admin can create a permanent student identity'
);
select lives_ok(
  $$insert into public.teachers (school_id, teacher_code, first_name_th, last_name_th)
    values ('14000000-0000-0000-0000-000000000001', 'T001', 'ครู', 'หนึ่ง')$$,
  'Admin can create a teacher in their school'
);
select lives_ok(
  $$update public.academic_years set status = 'CLOSED' where id = '24000000-0000-0000-0000-000000000010';
    update public.terms set status = 'CLOSED' where academic_year_id = '24000000-0000-0000-0000-000000000010';
    update public.grade_levels set is_active = false where id = '44000000-0000-0000-0000-000000000010';
    update public.sections set is_active = false where code = 'G8-1' and academic_year_id = '24000000-0000-0000-0000-000000000010';
    update public.subjects set is_active = false where subject_code = 'S4A101';
    update public.teachers set is_active = false where teacher_code = 'T001';
    update public.students set status = 'INACTIVE' where student_code = 'S4A002'$$,
  'Admin can safely close or deactivate every setup entity'
);
select is((select count(*) from public.teachers), 1::bigint, 'Admin sees teachers in their school');
select throws_ok(
  $$insert into public.teachers (school_id, teacher_code, first_name_th, last_name_th)
    values ('14000000-0000-0000-0000-000000000002', 'T002', 'ครู', 'ข้ามโรงเรียน')$$,
  '42501', null, 'Admin cannot create a teacher in another school'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '04000000-0000-0000-0000-000000000002', true);
select is((select count(*) from public.teachers), 1::bigint, 'Teacher can read teacher master data in their school');
select throws_ok(
  $$insert into public.teachers (school_id, teacher_code, first_name_th, last_name_th)
    values ('14000000-0000-0000-0000-000000000001', 'DENIED', 'ห้าม', 'เพิ่ม')$$,
  '42501', null, 'Teacher cannot create teacher master data'
);
select throws_ok(
  $$insert into public.academic_years (school_id, name, start_date, end_date)
    values ('14000000-0000-0000-0000-000000000001', 'DENIED', '2028-05-01', '2029-03-31')$$,
  '42501', null, 'Teacher cannot create academic years'
);
select throws_ok(
  $$insert into public.terms (school_id, academic_year_id, name, term_number, start_date, end_date)
    values ('14000000-0000-0000-0000-000000000001', '24000000-0000-0000-0000-000000000001', 'ห้ามเพิ่ม', 2, '2027-11-01', '2028-03-31')$$,
  '42501', null, 'Teacher cannot create terms'
);
select throws_ok(
  $$insert into public.grade_levels (school_id, code, name_th, sort_order)
    values ('14000000-0000-0000-0000-000000000001', 'DENY-G', 'ห้ามเพิ่ม', 2)$$,
  '42501', null, 'Teacher cannot create grade levels'
);
select throws_ok(
  $$insert into public.sections (school_id, academic_year_id, grade_level_id, code, name_th)
    values ('14000000-0000-0000-0000-000000000001', '24000000-0000-0000-0000-000000000001', '44000000-0000-0000-0000-000000000001', 'DENY-S', 'ห้ามเพิ่ม')$$,
  '42501', null, 'Teacher cannot create sections'
);
select throws_ok(
  $$insert into public.subjects (school_id, subject_code, name_th)
    values ('14000000-0000-0000-0000-000000000001', 'DENY-SUB', 'ห้ามเพิ่ม')$$,
  '42501', null, 'Teacher cannot create subjects'
);
select throws_ok(
  $$insert into public.students (school_id, student_code, first_name_th, last_name_th)
    values ('14000000-0000-0000-0000-000000000001', 'DENY-STU', 'ห้าม', 'เพิ่ม')$$,
  '42501', null, 'Teacher cannot create student identities'
);
select is_empty(
  $$update public.teachers set first_name_th = 'แก้ไม่ได้' returning id$$,
  'Teacher cannot update setup records'
);
select is_empty(
  $$delete from public.academic_years returning id$$,
  'Teacher cannot delete setup records'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '04000000-0000-0000-0000-000000000003', true);
select is((select count(*) from public.teachers), 0::bigint, 'non-member sees no teacher data');

reset role;
select throws_ok(
  $$insert into public.teachers (school_id, teacher_code, first_name_th, last_name_th, profile_id)
    values ('14000000-0000-0000-0000-000000000001', 'T003', 'ครู', 'ซ้ำบัญชี', '04000000-0000-0000-0000-000000000002'),
           ('14000000-0000-0000-0000-000000000001', 'T004', 'ครู', 'ซ้ำบัญชีสอง', '04000000-0000-0000-0000-000000000002')$$,
  '23505', null, 'one Auth profile cannot link to multiple teachers'
);

select * from finish();
rollback;
