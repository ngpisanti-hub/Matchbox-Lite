begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(26);

insert into auth.users (id, email) values
  ('07000000-0000-4000-8000-000000000001', 'stage5b-admin@matchbox.test'),
  ('07000000-0000-4000-8000-000000000002', 'stage5b-teacher@matchbox.test'),
  ('07000000-0000-4000-8000-000000000003', 'stage5b-unassigned@matchbox.test'),
  ('07000000-0000-4000-8000-000000000004', 'stage5b-outsider@matchbox.test');

insert into public.schools (id, code, name_th)
values ('17000000-0000-4000-8000-000000000001', 'S5B', 'โรงเรียน Stage 5B');
insert into public.school_memberships (school_id, user_id, role) values
  ('17000000-0000-4000-8000-000000000001', '07000000-0000-4000-8000-000000000001', 'ADMIN'),
  ('17000000-0000-4000-8000-000000000001', '07000000-0000-4000-8000-000000000002', 'TEACHER'),
  ('17000000-0000-4000-8000-000000000001', '07000000-0000-4000-8000-000000000003', 'TEACHER');
insert into public.academic_years (id, school_id, name, start_date, end_date, status)
values ('27000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', '2569', '2026-05-01', '2027-03-31', 'ACTIVE');
insert into public.terms (id, school_id, academic_year_id, name, term_number, start_date, end_date, status)
values ('37000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', '27000000-0000-4000-8000-000000000001', 'ภาคเรียนที่ 1', 1, '2026-05-18', '2026-10-10', 'ACTIVE');
insert into public.grade_levels (id, school_id, code, name_th, sort_order)
values ('47000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', 'G7', 'มัธยมศึกษาปีที่ 1', 1);
insert into public.sections (id, school_id, academic_year_id, grade_level_id, code, name_th)
values ('57000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', '27000000-0000-4000-8000-000000000001', '47000000-0000-4000-8000-000000000001', 'G7-1', 'ม.1/1');
insert into public.subjects (id, school_id, subject_code, name_th)
values ('67000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', 'ว21101', 'วิทยาศาสตร์ 1');
insert into public.teachers (id, school_id, teacher_code, first_name_th, last_name_th, profile_id) values
  ('77000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', 'T001', 'ครู', 'ผู้สอน', '07000000-0000-4000-8000-000000000002'),
  ('77000000-0000-4000-8000-000000000002', '17000000-0000-4000-8000-000000000001', 'T002', 'ครู', 'ไม่ได้รับมอบหมาย', '07000000-0000-4000-8000-000000000003');
insert into public.students (id, school_id, student_code, first_name_th, last_name_th) values
  ('87000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', 'S001', 'นักเรียน', 'หนึ่ง'),
  ('87000000-0000-4000-8000-000000000002', '17000000-0000-4000-8000-000000000001', 'S002', 'นักเรียน', 'สอง');
insert into public.enrollments (id, school_id, student_id, academic_year_id, section_id, enrollment_number, enrolled_on) values
  ('97000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', '87000000-0000-4000-8000-000000000001', '27000000-0000-4000-8000-000000000001', '57000000-0000-4000-8000-000000000001', 1, '2026-05-18'),
  ('97000000-0000-4000-8000-000000000002', '17000000-0000-4000-8000-000000000001', '87000000-0000-4000-8000-000000000002', '27000000-0000-4000-8000-000000000001', '57000000-0000-4000-8000-000000000001', 2, '2026-05-18');
insert into public.course_offerings (id, school_id, term_id, subject_id, section_id, teacher_id, teacher_user_id)
values ('a7000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', '37000000-0000-4000-8000-000000000001', '67000000-0000-4000-8000-000000000001', '57000000-0000-4000-8000-000000000001', '77000000-0000-4000-8000-000000000001', '07000000-0000-4000-8000-000000000002');
insert into public.assessment_categories (id, school_id, course_offering_id, name, weight_percent)
values ('c7000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', 'a7000000-0000-4000-8000-000000000001', 'คะแนนรวม', 100);
insert into public.assessments (id, school_id, course_offering_id, category_id, title, max_score, assessment_date, sort_order) values
  ('d7000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001', 'a7000000-0000-4000-8000-000000000001', 'c7000000-0000-4000-8000-000000000001', 'งานที่ 1', 20, '2026-06-01', 1),
  ('d7000000-0000-4000-8000-000000000002', '17000000-0000-4000-8000-000000000001', 'a7000000-0000-4000-8000-000000000001', 'c7000000-0000-4000-8000-000000000001', 'งานที่ 2', 10, '2026-07-01', 2),
  ('d7000000-0000-4000-8000-000000000003', '17000000-0000-4000-8000-000000000001', 'a7000000-0000-4000-8000-000000000001', 'c7000000-0000-4000-8000-000000000001', 'ฉบับร่าง', 10, '2026-08-01', 3);
update public.assessments set status = 'ACTIVE' where id in (
  'd7000000-0000-4000-8000-000000000001',
  'd7000000-0000-4000-8000-000000000002'
);

select has_function('public', 'save_score_grid', array['uuid', 'jsonb'], 'bulk score save function exists');
select ok(has_function_privilege('authenticated', 'public.save_score_grid(uuid,jsonb)', 'EXECUTE'), 'authenticated users can invoke the guarded save function');
select ok(not has_function_privilege('anon', 'public.save_score_grid(uuid,jsonb)', 'EXECUTE'), 'anonymous users cannot invoke score saves');
select col_has_check('public', 'student_scores', 'score_status', 'score status is database constrained');

set local role authenticated;
select set_config('request.jwt.claim.sub', '07000000-0000-4000-8000-000000000002', true);
select is((select count(*)::integer from public.enrollments), 2, 'assigned teacher sees the live annual roster before score rows exist');
select is((select count(*)::integer from public.students), 2, 'assigned teacher sees students in the live roster');
select is((select count(*)::integer from public.course_enrollments), 0, 'course roster starts empty');
select lives_ok(
  $$select public.save_score_grid('a7000000-0000-4000-8000-000000000001', '[
    {"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":18},
    {"enrollment_id":"97000000-0000-4000-8000-000000000002","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"ABSENT","score":null},
    {"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000002","score_status":"MISSING","score":null},
    {"enrollment_id":"97000000-0000-4000-8000-000000000002","assessment_id":"d7000000-0000-4000-8000-000000000002","score_status":"EXEMPT","score":null}
  ]'::jsonb)$$,
  'assigned teacher saves a pasted score block atomically'
);
select is((select count(*)::integer from public.course_enrollments), 2, 'save materializes stable course enrollment IDs');
select is((select count(*)::integer from public.student_scores), 4, 'all four score cells are saved');
select is((select score from public.student_scores where assessment_id = 'd7000000-0000-4000-8000-000000000001' and score_status = 'SCORED'), 18.00::numeric, 'numeric score is preserved');
select is((select count(*)::integer from public.student_scores where score_status in ('ABSENT', 'MISSING', 'EXEMPT')), 3, 'special score statuses are preserved without zero conversion');
select throws_ok(
  $$select public.save_score_grid('a7000000-0000-4000-8000-000000000001', '[
    {"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":21},
    {"enrollment_id":"97000000-0000-4000-8000-000000000002","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":9}
  ]'::jsonb)$$,
  'P0001', null, 'over-maximum score rejects the whole save'
);
select is((select count(*)::integer from public.student_scores where score_status = 'SCORED'), 1, 'failed bulk save leaves existing cells unchanged');
select lives_ok(
  $$select public.save_score_grid('a7000000-0000-4000-8000-000000000001', '[
    {"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000002","score_status":"INCOMPLETE","score":null},
    {"enrollment_id":"97000000-0000-4000-8000-000000000002","assessment_id":"d7000000-0000-4000-8000-000000000002","score_status":"NOT_GRADED","score":null}
  ]'::jsonb)$$,
  'saved cells can change status or be cleared'
);
select is((select count(*)::integer from public.student_scores), 3, 'clearing a cell removes its stored score row');
select is((select count(*)::integer from public.student_scores where score_status = 'INCOMPLETE'), 1, 'incomplete remains a distinct unresolved status');
select throws_ok(
  $$insert into public.student_scores (school_id, course_offering_id, assessment_id, course_enrollment_id, score, score_status)
    select '17000000-0000-4000-8000-000000000001', 'a7000000-0000-4000-8000-000000000001', 'd7000000-0000-4000-8000-000000000003', id, 5, 'SCORED'
    from public.course_enrollments limit 1$$,
  'P0001', null, 'database rejects scores for draft assessments'
);

select set_config('request.jwt.claim.sub', '07000000-0000-4000-8000-000000000003', true);
select throws_ok(
  $$select public.save_score_grid('a7000000-0000-4000-8000-000000000001', '[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":10}]'::jsonb)$$,
  'P0001', null, 'unassigned teacher cannot save scores'
);

select set_config('request.jwt.claim.sub', '07000000-0000-4000-8000-000000000001', true);
select lives_ok(
  $$select public.save_score_grid('a7000000-0000-4000-8000-000000000001', '[{"enrollment_id":"97000000-0000-4000-8000-000000000002","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":10}]'::jsonb)$$,
  'admin can save scores'
);
reset role;
-- Stage 5C requires readiness before a submitted fixture can exist. Preserve
-- the three stored cells and sum while resolving Incomplete and the blank.
update public.student_scores set score=0,score_status='SCORED' where score_status='INCOMPLETE';
insert into public.student_scores(school_id,course_offering_id,assessment_id,course_enrollment_id,score_status)
  select ce.school_id,ce.course_offering_id,a.id,ce.id,'EXEMPT' from public.course_enrollments ce
join public.assessments a on a.course_offering_id=ce.course_offering_id and a.status='ACTIVE'
where ce.course_offering_id='a7000000-0000-4000-8000-000000000001'
and not exists(select 1 from public.student_scores ss where ss.course_enrollment_id=ce.id and ss.assessment_id=a.id);
update public.gradebooks set status = 'SUBMITTED' where course_offering_id = 'a7000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub', '07000000-0000-4000-8000-000000000001', true);
select throws_ok(
  $$select public.save_score_grid('a7000000-0000-4000-8000-000000000001', '[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":10}]'::jsonb)$$,
  'P0001', null, 'submitted gradebook is read-only for admin too'
);

select set_config('request.jwt.claim.sub', '07000000-0000-4000-8000-000000000002', true);
select is((select count(*)::integer from public.student_scores), 4, 'assigned teacher can still read submitted scores');
select lives_ok(
  $$update public.student_scores set score = 11 where score_status = 'SCORED'$$,
  'RLS safely filters direct score changes after submission'
);
select is(
  (select sum(score) from public.student_scores where score_status = 'SCORED'),
  28.00::numeric,
  'submitted scores remain unchanged'
);

select set_config('request.jwt.claim.sub', '07000000-0000-4000-8000-000000000004', true);
select is((select count(*)::integer from public.student_scores), 0, 'outsider sees no scores');
select is((select count(*)::integer from public.enrollments), 0, 'outsider sees no roster');

select * from finish();
rollback;
