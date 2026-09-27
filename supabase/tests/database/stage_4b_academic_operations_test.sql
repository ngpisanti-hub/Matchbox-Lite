begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(26);

insert into auth.users (id, email) values
  ('05000000-0000-0000-0000-000000000001', 'stage4b-admin@matchbox.test'),
  ('05000000-0000-0000-0000-000000000002', 'stage4b-teacher@matchbox.test'),
  ('05000000-0000-0000-0000-000000000003', 'stage4b-outsider@matchbox.test');

insert into public.schools (id, code, name_th) values
  ('15000000-0000-0000-0000-000000000001', 'S4B-A', 'โรงเรียน Stage 4B'),
  ('15000000-0000-0000-0000-000000000002', 'S4B-B', 'โรงเรียนอื่น');

insert into public.school_memberships (school_id, user_id, role) values
  ('15000000-0000-0000-0000-000000000001', '05000000-0000-0000-0000-000000000001', 'ADMIN'),
  ('15000000-0000-0000-0000-000000000001', '05000000-0000-0000-0000-000000000002', 'TEACHER');

insert into public.academic_years (id, school_id, name, start_date, end_date, status) values
  ('25000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', '2569', '2026-05-01', '2027-03-31', 'ACTIVE'),
  ('25000000-0000-0000-0000-000000000002', '15000000-0000-0000-0000-000000000001', '2570', '2027-05-01', '2028-03-31', 'PLANNED');

insert into public.terms (id, school_id, academic_year_id, name, term_number, start_date, end_date, status) values
  ('35000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', '25000000-0000-0000-0000-000000000001', 'ภาคเรียนที่ 1', 1, '2026-05-18', '2026-10-10', 'ACTIVE'),
  ('35000000-0000-0000-0000-000000000002', '15000000-0000-0000-0000-000000000001', '25000000-0000-0000-0000-000000000002', 'ภาคเรียนที่ 1', 1, '2027-05-17', '2027-10-10', 'PLANNED');

insert into public.grade_levels (id, school_id, code, name_th, sort_order) values
  ('45000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', 'G7', 'มัธยมศึกษาปีที่ 1', 1),
  ('45000000-0000-0000-0000-000000000002', '15000000-0000-0000-0000-000000000001', 'G8', 'มัธยมศึกษาปีที่ 2', 2);

insert into public.sections (id, school_id, academic_year_id, grade_level_id, code, name_th) values
  ('55000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', '25000000-0000-0000-0000-000000000001', '45000000-0000-0000-0000-000000000001', 'G7-1', 'ม.1/1'),
  ('55000000-0000-0000-0000-000000000002', '15000000-0000-0000-0000-000000000001', '25000000-0000-0000-0000-000000000001', '45000000-0000-0000-0000-000000000002', 'G8-1', 'ม.2/1'),
  ('55000000-0000-0000-0000-000000000003', '15000000-0000-0000-0000-000000000001', '25000000-0000-0000-0000-000000000002', '45000000-0000-0000-0000-000000000002', 'G8-1', 'ม.2/1');

insert into public.subjects (id, school_id, subject_code, name_th) values
  ('65000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', 'อ21101', 'ภาษาอังกฤษ 1'),
  ('65000000-0000-0000-0000-000000000002', '15000000-0000-0000-0000-000000000001', 'ว21101', 'วิทยาศาสตร์ 1');

insert into public.teachers (id, school_id, teacher_code, first_name_th, last_name_th, profile_id, is_active) values
  ('75000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', 'T001', 'ครู', 'เชื่อมบัญชี', '05000000-0000-0000-0000-000000000002', true),
  ('75000000-0000-0000-0000-000000000002', '15000000-0000-0000-0000-000000000001', 'T002', 'ครู', 'ยังไม่เชื่อม', null, true),
  ('75000000-0000-0000-0000-000000000003', '15000000-0000-0000-0000-000000000001', 'T003', 'ครู', 'ปิดใช้งาน', null, false);

insert into public.students (id, school_id, student_code, first_name_th, last_name_th) values
  ('85000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', 'S001', 'นักเรียน', 'หนึ่ง');

select has_table('public', 'enrollment_history', 'enrollment history table exists');
select has_column('public', 'course_offerings', 'teacher_id', 'offerings use stable teacher IDs');
select col_not_null('public', 'course_offerings', 'teacher_id', 'teacher assignment is required');
select col_not_null('public', 'enrollments', 'enrolled_on', 'enrollment effective date is required');
select ok((select relrowsecurity from pg_class where oid = 'public.enrollment_history'::regclass), 'enrollment history has RLS');

set local role authenticated;
select set_config('request.jwt.claim.sub', '05000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$insert into public.enrollments (id, school_id, student_id, academic_year_id, section_id, enrolled_on)
    values ('95000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', '85000000-0000-0000-0000-000000000001', '25000000-0000-0000-0000-000000000001', '55000000-0000-0000-0000-000000000001', '2026-05-18')$$,
  'Admin creates an annual enrollment'
);
select throws_ok(
  $$insert into public.enrollments (school_id, student_id, academic_year_id, section_id, enrolled_on)
    values ('15000000-0000-0000-0000-000000000001', '85000000-0000-0000-0000-000000000001', '25000000-0000-0000-0000-000000000001', '55000000-0000-0000-0000-000000000002', '2026-05-18')$$,
  '23505', null, 'Only one annual enrollment exists per student and year'
);
select throws_ok(
  $$update public.enrollments set section_id = '55000000-0000-0000-0000-000000000003'
    where id = '95000000-0000-0000-0000-000000000001'$$,
  'P0001', null, 'Enrollment section must match its academic year'
);

select lives_ok(
  $$insert into public.course_offerings (id, school_id, term_id, subject_id, section_id, teacher_id)
    values ('a5000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', '35000000-0000-0000-0000-000000000001', '65000000-0000-0000-0000-000000000001', '55000000-0000-0000-0000-000000000001', '75000000-0000-0000-0000-000000000001')$$,
  'Admin creates an offering with one primary teacher'
);
select lives_ok(
  $$insert into public.course_offerings (id, school_id, term_id, subject_id, section_id, teacher_id)
    values ('a5000000-0000-0000-0000-000000000002', '15000000-0000-0000-0000-000000000001', '35000000-0000-0000-0000-000000000001', '65000000-0000-0000-0000-000000000002', '55000000-0000-0000-0000-000000000002', '75000000-0000-0000-0000-000000000002')$$,
  'An active teacher can be assigned before account linking'
);
select throws_ok(
  $$insert into public.course_offerings (school_id, term_id, subject_id, section_id, teacher_id)
    values ('15000000-0000-0000-0000-000000000001', '35000000-0000-0000-0000-000000000001', '65000000-0000-0000-0000-000000000001', '55000000-0000-0000-0000-000000000001', '75000000-0000-0000-0000-000000000001')$$,
  '23505', null, 'Duplicate semester subject and section offering is rejected'
);
select throws_ok(
  $$insert into public.course_offerings (school_id, term_id, subject_id, section_id, teacher_id)
    values ('15000000-0000-0000-0000-000000000001', '35000000-0000-0000-0000-000000000001', '65000000-0000-0000-0000-000000000002', '55000000-0000-0000-0000-000000000001', '75000000-0000-0000-0000-000000000003')$$,
  'P0001', null, 'Inactive teachers cannot receive new assignments'
);
select throws_ok(
  $$insert into public.course_offerings (school_id, term_id, subject_id, section_id, teacher_id)
    values ('15000000-0000-0000-0000-000000000001', '35000000-0000-0000-0000-000000000001', '65000000-0000-0000-0000-000000000002', '55000000-0000-0000-0000-000000000003', '75000000-0000-0000-0000-000000000001')$$,
  'P0001', null, 'Offering term and section must share an academic year'
);

select set_config('request.jwt.claim.sub', '05000000-0000-0000-0000-000000000002', true);
select is((select count(*)::integer from public.course_offerings), 1, 'Teacher sees only their assigned offering');
select is((select count(*)::integer from public.enrollments), 1, 'Assigned teacher sees the generated active roster enrollment');
select is((select count(*)::integer from public.students), 1, 'Assigned teacher sees roster student identity');
select lives_ok(
  $$update public.course_offerings set status = 'ARCHIVED'
    where id = 'a5000000-0000-0000-0000-000000000001'$$,
  'Unauthorized teacher update is safely ignored by RLS'
);
select is(
  (select status from public.course_offerings where id = 'a5000000-0000-0000-0000-000000000001'),
  'ACTIVE',
  'Teacher cannot modify an offering'
);
select is((select count(*)::integer from public.enrollment_history), 0, 'Teacher cannot read enrollment history');

select set_config('request.jwt.claim.sub', '05000000-0000-0000-0000-000000000001', true);
select lives_ok(
  $$select public.transfer_student_enrollment('95000000-0000-0000-0000-000000000001', '55000000-0000-0000-0000-000000000002', '2026-08-01')$$,
  'Admin transfers a student atomically'
);
select is(
  (select section_id from public.enrollments where id = '95000000-0000-0000-0000-000000000001'),
  '55000000-0000-0000-0000-000000000002'::uuid,
  'Current annual enrollment moves to the destination section'
);
select is((select count(*)::integer from public.enrollment_history), 1, 'Transfer creates one immutable history row');
select is(
  (select effective_to from public.enrollment_history where enrollment_id = '95000000-0000-0000-0000-000000000001'),
  '2026-07-31'::date,
  'Transfer history ends one day before the new placement'
);

select set_config('request.jwt.claim.sub', '05000000-0000-0000-0000-000000000002', true);
select is((select count(*)::integer from public.students), 0, 'Teacher loses roster visibility after the student transfers away');

select set_config('request.jwt.claim.sub', '05000000-0000-0000-0000-000000000003', true);
select is((select count(*)::integer from public.course_offerings), 0, 'Outsider cannot see offerings');
select throws_ok(
  $$insert into public.course_offerings (school_id, term_id, subject_id, section_id, teacher_id)
    values ('15000000-0000-0000-0000-000000000001', '35000000-0000-0000-0000-000000000001', '65000000-0000-0000-0000-000000000002', '55000000-0000-0000-0000-000000000001', '75000000-0000-0000-0000-000000000001')$$,
  'P0001', null, 'Outsider cannot create offerings'
);

select * from finish();
rollback;
