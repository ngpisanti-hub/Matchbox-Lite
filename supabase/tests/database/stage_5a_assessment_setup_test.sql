begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(30);

insert into auth.users (id, email) values
  ('06000000-0000-0000-0000-000000000001', 'stage5a-admin@matchbox.test'),
  ('06000000-0000-0000-0000-000000000002', 'stage5a-teacher@matchbox.test'),
  ('06000000-0000-0000-0000-000000000003', 'stage5a-unassigned@matchbox.test'),
  ('06000000-0000-0000-0000-000000000004', 'stage5a-outsider@matchbox.test');

insert into public.schools (id, code, name_th)
values ('16000000-0000-0000-0000-000000000001', 'S5A', 'โรงเรียน Stage 5A');

insert into public.school_memberships (school_id, user_id, role) values
  ('16000000-0000-0000-0000-000000000001', '06000000-0000-0000-0000-000000000001', 'ADMIN'),
  ('16000000-0000-0000-0000-000000000001', '06000000-0000-0000-0000-000000000002', 'TEACHER'),
  ('16000000-0000-0000-0000-000000000001', '06000000-0000-0000-0000-000000000003', 'TEACHER');

insert into public.academic_years (id, school_id, name, start_date, end_date, status)
values ('26000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', '2569', '2026-05-01', '2027-03-31', 'ACTIVE');
insert into public.terms (id, school_id, academic_year_id, name, term_number, start_date, end_date, status)
values ('36000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', '26000000-0000-0000-0000-000000000001', 'ภาคเรียนที่ 1', 1, '2026-05-18', '2026-10-10', 'ACTIVE');
insert into public.grade_levels (id, school_id, code, name_th, sort_order)
values ('46000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', 'G7', 'มัธยมศึกษาปีที่ 1', 1);
insert into public.sections (id, school_id, academic_year_id, grade_level_id, code, name_th) values
  ('56000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', '26000000-0000-0000-0000-000000000001', '46000000-0000-0000-0000-000000000001', 'G7-1', 'ม.1/1'),
  ('56000000-0000-0000-0000-000000000002', '16000000-0000-0000-0000-000000000001', '26000000-0000-0000-0000-000000000001', '46000000-0000-0000-0000-000000000001', 'G7-2', 'ม.1/2');
insert into public.subjects (id, school_id, subject_code, name_th) values
  ('66000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', 'อ21101', 'ภาษาอังกฤษ 1'),
  ('66000000-0000-0000-0000-000000000002', '16000000-0000-0000-0000-000000000001', 'อ21201', 'ภาษาอังกฤษเพิ่มเติม');
insert into public.teachers (id, school_id, teacher_code, first_name_th, last_name_th, profile_id) values
  ('76000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', 'T001', 'ครู', 'ผู้สอน', '06000000-0000-0000-0000-000000000002'),
  ('76000000-0000-0000-0000-000000000002', '16000000-0000-0000-0000-000000000001', 'T002', 'ครู', 'ไม่ได้รับมอบหมาย', '06000000-0000-0000-0000-000000000003');
insert into public.students (id, school_id, student_code, first_name_th, last_name_th)
values ('86000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', 'S001', 'นักเรียน', 'หนึ่ง');
insert into public.enrollments (id, school_id, student_id, academic_year_id, section_id, enrolled_on)
values ('96000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', '86000000-0000-0000-0000-000000000001', '26000000-0000-0000-0000-000000000001', '56000000-0000-0000-0000-000000000001', '2026-05-18');
insert into public.course_offerings (id, school_id, term_id, subject_id, section_id, teacher_id, teacher_user_id) values
  ('a6000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', '36000000-0000-0000-0000-000000000001', '66000000-0000-0000-0000-000000000001', '56000000-0000-0000-0000-000000000001', '76000000-0000-0000-0000-000000000001', '06000000-0000-0000-0000-000000000002'),
  ('a6000000-0000-0000-0000-000000000002', '16000000-0000-0000-0000-000000000001', '36000000-0000-0000-0000-000000000001', '66000000-0000-0000-0000-000000000002', '56000000-0000-0000-0000-000000000002', '76000000-0000-0000-0000-000000000001', '06000000-0000-0000-0000-000000000002');
insert into public.course_enrollments (id, school_id, course_offering_id, enrollment_id)
values ('b6000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', '96000000-0000-0000-0000-000000000001');
insert into public.assessment_categories (id, school_id, course_offering_id, name, weight_percent)
values ('c6000000-0000-0000-0000-000000000009', '16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000002', 'หมวดทดสอบสถานะ', 25);

select has_column('public', 'assessment_categories', 'weight_percent', 'categories have weights');
select col_not_null('public', 'assessment_categories', 'weight_percent', 'category weight is required');
select has_column('public', 'assessments', 'assessment_date', 'assessments have dates');
select col_not_null('public', 'assessments', 'assessment_date', 'assessment date is required');
select throws_ok(
  $$insert into public.assessments (school_id, course_offering_id, category_id, title, max_score, assessment_date, status)
    values ('16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000002', 'c6000000-0000-0000-0000-000000000009', 'ผิด', 10, '2026-06-01', 'INVALID')$$,
  'P0001', null, 'invalid assessment status is rejected'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '06000000-0000-0000-0000-000000000002', true);
select is((select count(*)::integer from public.course_offerings), 2, 'assigned teacher sees assigned offerings');
select lives_ok(
  $$insert into public.assessment_categories (id, school_id, course_offering_id, name, weight_percent, sort_order)
    values ('c6000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', 'ระหว่างเรียน', 60, 1)$$,
  'assigned teacher creates a category'
);
select lives_ok(
  $$insert into public.assessment_categories (id, school_id, course_offering_id, name, weight_percent, sort_order)
    values ('c6000000-0000-0000-0000-000000000002', '16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', 'ปลายภาค', 40, 2)$$,
  'assigned teacher creates a second category'
);
select is((select sum(weight_percent) from public.assessment_categories where course_offering_id = 'a6000000-0000-0000-0000-000000000001'), 100.00::numeric, 'active category weights total 100 percent');
select lives_ok(
  $$insert into public.assessments (id, school_id, course_offering_id, category_id, title, max_score, assessment_date, sort_order)
    values ('d6000000-0000-0000-0000-000000000001', '16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', 'c6000000-0000-0000-0000-000000000001', 'งานที่ 1', 20, '2026-06-01', 1)$$,
  'new assessment begins as a draft'
);
select throws_ok(
  $$insert into public.assessments (school_id, course_offering_id, category_id, title, max_score, assessment_date)
    values ('16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', 'c6000000-0000-0000-0000-000000000001', 'นอกภาคเรียน', 10, '2026-05-01')$$,
  'P0001', null, 'assessment date outside the semester is rejected'
);
select throws_ok(
  $$insert into public.assessments (school_id, course_offering_id, category_id, title, max_score, assessment_date, status)
    values ('16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', 'c6000000-0000-0000-0000-000000000001', 'ข้ามร่าง', 10, '2026-06-01', 'ACTIVE')$$,
  'P0001', null, 'new assessment cannot skip the draft state'
);
select lives_ok(
  $$update public.assessments set status = 'ACTIVE' where id = 'd6000000-0000-0000-0000-000000000001'$$,
  'draft activates when weights total 100 percent'
);
select throws_ok(
  $$update public.assessments set status = 'DRAFT' where id = 'd6000000-0000-0000-0000-000000000001'$$,
  'P0001', null, 'active assessment cannot return to draft'
);
select lives_ok(
  $$update public.assessments set status = 'ARCHIVED' where id = 'd6000000-0000-0000-0000-000000000001'$$,
  'active assessment can be archived'
);
select throws_ok(
  $$update public.assessments set title = 'แก้ไม่ได้' where id = 'd6000000-0000-0000-0000-000000000001'$$,
  'P0001', null, 'archived assessment is immutable'
);
select lives_ok(
  $$insert into public.assessments (id, school_id, course_offering_id, category_id, title, max_score, assessment_date, sort_order)
    values ('d6000000-0000-0000-0000-000000000002', '16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', 'c6000000-0000-0000-0000-000000000001', 'งานที่ 2', 20, '2026-07-01', 2)$$,
  'teacher creates another draft'
);
select lives_ok(
  $$update public.assessments set status = 'ACTIVE' where id = 'd6000000-0000-0000-0000-000000000002'$$,
  'second draft activates'
);
select throws_ok(
  $$update public.assessment_categories set is_active = false where id = 'c6000000-0000-0000-0000-000000000001'$$,
  'P0001', null, 'category with active assessments cannot be archived'
);

select set_config('request.jwt.claim.sub', '06000000-0000-0000-0000-000000000003', true);
select throws_ok(
  $$insert into public.assessment_categories (school_id, course_offering_id, name, weight_percent)
    values ('16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', 'ไม่ได้รับอนุญาต', 10)$$,
  '42501', null, 'unassigned teacher cannot create categories'
);

select set_config('request.jwt.claim.sub', '06000000-0000-0000-0000-000000000001', true);
select lives_ok(
  $$insert into public.assessment_categories (id, school_id, course_offering_id, name, weight_percent)
    values ('c6000000-0000-0000-0000-000000000003', '16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000002', 'คะแนนรวม', 50)$$,
  'admin can configure an offering'
);
select throws_ok(
  $$insert into public.assessment_categories (school_id, course_offering_id, name, weight_percent)
    values ('16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000002', 'เกิน', 101)$$,
  '23514', null, 'category weight above 100 is rejected'
);
select lives_ok(
  $$insert into public.assessments (id, school_id, course_offering_id, category_id, title, max_score, assessment_date)
    values ('d6000000-0000-0000-0000-000000000003', '16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000002', 'c6000000-0000-0000-0000-000000000003', 'ยังไม่พร้อม', 10, '2026-06-01')$$,
  'draft can be prepared before category weights are complete'
);
select throws_ok(
  $$update public.assessments set status = 'ACTIVE' where id = 'd6000000-0000-0000-0000-000000000003'$$,
  'P0001', null, 'activation requires category weights totaling exactly 100 percent'
);

select set_config('request.jwt.claim.sub', '06000000-0000-0000-0000-000000000002', true);
select lives_ok(
  $$insert into public.student_scores (school_id, course_offering_id, assessment_id, course_enrollment_id, score, score_status)
    values ('16000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', 'd6000000-0000-0000-0000-000000000002', 'b6000000-0000-0000-0000-000000000001', 18, 'SCORED')$$,
  'assigned teacher can create a score fixture'
);
select throws_ok(
  $$update public.assessment_categories set weight_percent = 50 where id = 'c6000000-0000-0000-0000-000000000001'$$,
  'P0001', null, 'category weight is protected after scores exist'
);
select throws_ok(
  $$update public.assessments set max_score = 25 where id = 'd6000000-0000-0000-0000-000000000002'$$,
  'P0001', null, 'scored assessment maximum is protected'
);
select throws_ok(
  $$delete from public.assessments where id = 'd6000000-0000-0000-0000-000000000002'$$,
  '23503', null, 'scored assessment cannot be deleted'
);

select set_config('request.jwt.claim.sub', '06000000-0000-0000-0000-000000000004', true);
select is((select count(*)::integer from public.assessment_categories), 0, 'outsider sees no categories');
select is((select count(*)::integer from public.assessments), 0, 'outsider sees no assessments');

select * from finish();
rollback;
