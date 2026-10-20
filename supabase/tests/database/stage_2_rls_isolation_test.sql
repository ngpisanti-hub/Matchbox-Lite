begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(20);

insert into auth.users (id, email)
values
  ('01000000-0000-0000-0000-000000000001', 'admin-a@matchbox.test'),
  ('01000000-0000-0000-0000-000000000002', 'teacher-a@matchbox.test'),
  ('01000000-0000-0000-0000-000000000003', 'admin-b@matchbox.test'),
  ('01000000-0000-0000-0000-000000000004', 'outsider@matchbox.test');

insert into public.schools (id, code, name_th)
values
  ('11000000-0000-0000-0000-000000000001', 'RLS-A', 'โรงเรียนทดสอบ ก'),
  ('11000000-0000-0000-0000-000000000002', 'RLS-B', 'โรงเรียนทดสอบ ข');

insert into public.school_memberships (school_id, user_id, role)
values
  ('11000000-0000-0000-0000-000000000001', '01000000-0000-0000-0000-000000000001', 'ADMIN'),
  ('11000000-0000-0000-0000-000000000001', '01000000-0000-0000-0000-000000000002', 'TEACHER'),
  ('11000000-0000-0000-0000-000000000002', '01000000-0000-0000-0000-000000000003', 'ADMIN');

insert into public.academic_years (id, school_id, name, start_date, end_date, status)
values
  ('21000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', '2569', '2026-05-01', '2027-03-31', 'ACTIVE'),
  ('21000000-0000-0000-0000-000000000002', '11000000-0000-0000-0000-000000000002', '2569', '2026-05-01', '2027-03-31', 'ACTIVE');

insert into public.terms (id, school_id, academic_year_id, name, term_number, start_date, end_date, status)
values ('31000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', '21000000-0000-0000-0000-000000000001', 'ภาคเรียนที่ 1', 1, '2026-05-01', '2026-10-15', 'ACTIVE');

insert into public.grade_levels (id, school_id, code, name_th, sort_order)
values ('41000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', 'M1', 'มัธยมศึกษาปีที่ 1', 1);

insert into public.sections (id, school_id, academic_year_id, grade_level_id, code, name_th)
values ('51000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', '21000000-0000-0000-0000-000000000001', '41000000-0000-0000-0000-000000000001', 'M1-1', 'ม.1/1');

insert into public.students (id, school_id, student_code, first_name_th, last_name_th)
values
  ('61000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', 'A001', 'นักเรียน', 'หนึ่ง'),
  ('61000000-0000-0000-0000-000000000002', '11000000-0000-0000-0000-000000000002', 'B001', 'นักเรียน', 'สอง');

insert into public.enrollments (id, school_id, student_id, academic_year_id, section_id, enrolled_on)
values ('71000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000001', '21000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', '2026-05-01');

insert into public.subjects (id, school_id, subject_code, name_th)
values ('81000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', 'RLS101', 'วิชาทดสอบ');

insert into public.teachers(id,school_id,teacher_code,first_name_th,last_name_th,profile_id) values('c1000000-0000-0000-0000-000000000001','11000000-0000-0000-0000-000000000001','T001','ครู','ทดสอบ','01000000-0000-0000-0000-000000000002');

insert into public.course_offerings (id, school_id, term_id, subject_id, section_id, teacher_id, teacher_user_id)
values ('91000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000001', '81000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', '01000000-0000-0000-0000-000000000002');

insert into public.assessment_categories(id,school_id,course_offering_id,name,weight_percent) values('d1000000-0000-0000-0000-000000000001','11000000-0000-0000-0000-000000000001','91000000-0000-0000-0000-000000000001','คะแนนรวม',100);

insert into public.course_enrollments (id, school_id, course_offering_id, enrollment_id)
values ('a1000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '71000000-0000-0000-0000-000000000001');

select ok(not has_table_privilege('anon', 'public.schools', 'SELECT'), 'anonymous role has no school-table access');

set local role authenticated;
select set_config('request.jwt.claim.sub', '01000000-0000-0000-0000-000000000002', true);
select is((select count(*) from public.schools), 1::bigint, 'teacher sees only their school');
select is((select count(*) from public.course_offerings), 1::bigint, 'teacher sees their assigned offering');
select is((select count(*) from public.students), 1::bigint, 'teacher sees only assigned students');
select is((select count(*) from public.profiles), 2::bigint, 'teacher sees only profiles in their school');
select lives_ok(
  $$insert into public.assessments (school_id, course_offering_id, category_id, title, max_score)
    values ('11000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', 'งานครู', 10)$$,
  'teacher can add an assessment to an editable assigned course'
);
select throws_ok(
  $$insert into public.subjects (school_id, subject_code, name_th)
    values ('11000000-0000-0000-0000-000000000001', 'DENIED', 'ห้าม')$$,
  '42501', null, 'teacher cannot add school master data'
);
select is((select count(*) from public.audit_events), 0::bigint, 'teacher cannot read audit events');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '01000000-0000-0000-0000-000000000001', true);
select is((select count(*) from public.schools), 1::bigint, 'Admin sees only their school');
select is((select count(*) from public.students), 1::bigint, 'Admin sees only students in their school');
select lives_ok(
  $$insert into public.subjects (school_id, subject_code, name_th)
    values ('11000000-0000-0000-0000-000000000001', 'ADMIN-OK', 'เพิ่มได้')$$,
  'Admin can add master data in their school'
);
select throws_ok(
  $$insert into public.subjects (school_id, subject_code, name_th)
    values ('11000000-0000-0000-0000-000000000002', 'CROSS', 'ข้ามโรงเรียน')$$,
  '42501', null, 'Admin cannot add master data in another school'
);
select is_empty(
  $$update public.schools set name_th = 'ห้ามแก้'
    where id = '11000000-0000-0000-0000-000000000002'
    returning id$$,
  'Admin cannot update another school'
);
select is((select count(distinct school_id) from public.audit_events), 1::bigint, 'Admin audit visibility is limited to their school');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '01000000-0000-0000-0000-000000000004', true);
select is((select count(*) from public.schools), 0::bigint, 'non-member sees no schools');
select is((select count(*) from public.students), 0::bigint, 'non-member sees no students');
select is((select count(*) from public.course_offerings), 0::bigint, 'non-member sees no course offerings');

reset role;
update public.school_memberships
set is_active = false
where school_id = '11000000-0000-0000-0000-000000000001'
  and user_id = '01000000-0000-0000-0000-000000000002'
  and role = 'TEACHER';

set local role authenticated;
select set_config('request.jwt.claim.sub', '01000000-0000-0000-0000-000000000002', true);
select is((select count(*) from public.schools), 0::bigint, 'inactive teacher sees no schools');
select is((select count(*) from public.students), 0::bigint, 'inactive teacher sees no students');

reset role;
select throws_ok(
  $$insert into public.enrollments (school_id, student_id, academic_year_id, section_id, enrolled_on)
    values ('11000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000002', '21000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', '2026-05-01')$$,
  '23503', null, 'cross-school foreign keys reject mixed-school records'
);

select * from finish();
rollback;
