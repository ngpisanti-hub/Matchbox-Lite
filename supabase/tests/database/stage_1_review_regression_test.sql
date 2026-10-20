begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(23);

insert into auth.users (id, email)
values
  ('00000000-0000-0000-0000-000000000001', 'admin@matchbox.test'),
  ('00000000-0000-0000-0000-000000000002', 'teacher@matchbox.test');

insert into public.schools (id, code, name_th)
values ('10000000-0000-0000-0000-000000000001', 'MBX', 'โรงเรียนทดสอบ');

insert into public.school_memberships (school_id, user_id, role)
values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'ADMIN'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'TEACHER');

insert into public.academic_years (id, school_id, name, start_date, end_date, status)
values (
  '20000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '2569', '2026-05-01', '2027-03-31', 'ACTIVE'
);

select throws_ok(
  $$insert into public.academic_years (school_id, name, start_date, end_date, status)
    values ('10000000-0000-0000-0000-000000000001', '2570', '2027-05-01', '2028-03-31', 'ACTIVE')$$,
  '23505', null,
  'a school cannot have two active academic years'
);

insert into public.terms (id, school_id, academic_year_id, name, term_number, start_date, end_date, status)
values (
  '30000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'ภาคเรียนที่ 1', 1, '2026-05-01', '2026-10-15', 'ACTIVE'
);

select throws_ok(
  $$insert into public.terms (school_id, academic_year_id, name, term_number, start_date, end_date, status)
    values ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'ภาคเรียนที่ 2', 2, '2026-11-01', '2027-03-31', 'ACTIVE')$$,
  '23505', null,
  'a school cannot have two active terms'
);

insert into public.grade_levels (id, school_id, code, name_th, sort_order)
values ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'M1', 'มัธยมศึกษาปีที่ 1', 1);

insert into public.sections (id, school_id, academic_year_id, grade_level_id, code, name_th)
values ('50000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'M1-1', 'ม.1/1');

insert into public.students (id, school_id, student_code, first_name_th, last_name_th)
values ('60000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'S001', 'สมชาย', 'ทดสอบ');

insert into public.enrollments (id, school_id, student_id, academic_year_id, section_id, enrolled_on)
values ('70000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', '2026-05-01');

insert into public.subjects (id, school_id, subject_code, name_th)
values ('80000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'MATH101', 'คณิตศาสตร์');

insert into public.teachers(id,school_id,teacher_code,first_name_th,last_name_th,profile_id) values('c0000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','T001','ครู','ทดสอบ','00000000-0000-0000-0000-000000000002');

insert into public.course_offerings (id, school_id, term_id, subject_id, section_id, teacher_id, teacher_user_id)
values ('90000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002');

insert into public.assessment_categories(id,school_id,course_offering_id,name,weight_percent) values('d0000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','90000000-0000-0000-0000-000000000001','คะแนนรวม',100);

insert into public.course_enrollments (id, school_id, course_offering_id, enrollment_id, attendance_percentage)
values ('a0000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', 70);

insert into public.assessments (id, school_id, course_offering_id, category_id, title, max_score)
values ('b0000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'ปลายภาค', 100);

update public.assessments set status='ACTIVE' where id='b0000000-0000-0000-0000-000000000001';

insert into public.student_scores (school_id, course_offering_id, assessment_id, course_enrollment_id, score, score_status)
values ('10000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 85, 'SCORED');

select throws_ok(
  $$update public.assessments set max_score = 80 where id = 'b0000000-0000-0000-0000-000000000001'$$,
  'P0001', 'Scored assessments cannot change category or maximum score',
  'assessment maximum cannot be reduced below an existing score'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);

select is((select count(*) from public.course_offerings), 1::bigint, 'active assigned teacher can read the offering');

select lives_ok(
  $$select public.set_special_result('a0000000-0000-0000-0000-000000000001', 'MS', null)$$,
  'MS can use already-recorded qualifying attendance'
);

select is(
  (select attendance_percentage from public.course_enrollments where id = 'a0000000-0000-0000-0000-000000000001'),
  70.00::numeric,
  'omitted attendance preserves the recorded value'
);

reset role;

select throws_ok(
  $$update public.course_enrollments set attendance_percentage = 80 where id = 'a0000000-0000-0000-0000-000000000001'$$,
  'P0001', 'Attendance must remain below 80 percent while result is MS',
  'attendance cannot reach 80 while MS is set'
);

select throws_ok(
  $$update public.course_enrollments set attendance_percentage = null where id = 'a0000000-0000-0000-0000-000000000001'$$,
  'P0001', 'Attendance must remain below 80 percent while result is MS',
  'attendance cannot become null while MS is set'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);

select lives_ok(
  $$select public.set_special_result('a0000000-0000-0000-0000-000000000001', null, null)$$,
  'special result can be cleared'
);

select is(
  (select grade_value from public.final_results where course_enrollment_id = 'a0000000-0000-0000-0000-000000000001'),
  4.0::numeric,
  'clearing a special result restores the calculated grade'
);

select is(
  (select attendance_percentage from public.course_enrollments where id = 'a0000000-0000-0000-0000-000000000001'),
  70.00::numeric,
  'clearing a special result does not erase attendance'
);

select lives_ok(
  $$select public.transition_gradebook('90000000-0000-0000-0000-000000000001', 'SUBMITTED', null)$$,
  'teacher can submit a draft gradebook'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$select public.transition_gradebook('90000000-0000-0000-0000-000000000001', 'CORRECTION_REQUESTED', 'ตรวจแก้คะแนน')$$,
  'admin can request a correction'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);

select lives_ok(
  $$select public.transition_gradebook('90000000-0000-0000-0000-000000000001', 'SUBMITTED', null)$$,
  'teacher can resubmit a corrected gradebook'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);

select lives_ok(
  $$select public.transition_gradebook('90000000-0000-0000-0000-000000000001', 'FINALIZED', null)$$,
  'admin can finalize a submitted gradebook'
);

select lives_ok(
  $$select public.transition_gradebook('90000000-0000-0000-0000-000000000001', 'LOCKED', null)$$,
  'admin can lock a finalized gradebook'
);

select lives_ok(
  $$select public.transition_gradebook('90000000-0000-0000-0000-000000000001', 'CORRECTION_REQUESTED', 'เปิดแก้ไข')$$,
  'admin can unlock a gradebook for correction'
);

select is(
  (select count(*) from public.gradebook_status_history where gradebook_id = (select id from public.gradebooks where course_offering_id = '90000000-0000-0000-0000-000000000001')),
  7::bigint,
  'initial creation and every workflow transition are recorded'
);

reset role;

update public.school_memberships
set is_active = false
where school_id = '10000000-0000-0000-0000-000000000001'
  and user_id = '00000000-0000-0000-0000-000000000002'
  and role = 'TEACHER';

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);

select is((select count(*) from public.course_offerings), 0::bigint, 'deactivated teacher cannot read assigned offerings');
select is((select count(*) from public.enrollments), 0::bigint, 'deactivated teacher cannot read course enrollments');
select is((select count(*) from public.students), 0::bigint, 'deactivated teacher cannot read assigned students');
select is((select count(*) from public.gradebooks), 0::bigint, 'deactivated teacher cannot read gradebooks');
select is((select count(*) from public.assessments), 0::bigint, 'deactivated teacher cannot read assessments');

reset role;

select * from finish();
rollback;
