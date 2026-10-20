begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();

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


insert into public.subjects(id,school_id,subject_code,name_th) values('67000000-0000-4000-8000-000000000002','17000000-0000-4000-8000-000000000001','5C2','Empty gradebook');
insert into public.course_offerings(id,school_id,term_id,subject_id,section_id,teacher_id,teacher_user_id) values('a7000000-0000-4000-8000-000000000002','17000000-0000-4000-8000-000000000001','37000000-0000-4000-8000-000000000001','67000000-0000-4000-8000-000000000002','57000000-0000-4000-8000-000000000001','77000000-0000-4000-8000-000000000001','07000000-0000-4000-8000-000000000002');
-- Use a 1000-point assessment to exercise decimal grade boundaries exactly.
update public.assessments set max_score=1000 where id='d7000000-0000-4000-8000-000000000001';
update public.assessments set status='ARCHIVED' where id='d7000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000002',true);
select is((public.review_course_results('a7000000-0000-4000-8000-000000000002')->'rows'->0->>'status'),'NO_RESULTS','empty gradebook shows no results yet');
select is((select rounding_enabled from public.grading_policies where academic_year_id='27000000-0000-4000-8000-000000000001'),false,'new academic year defaults to no actual rounding');
select throws_ok($$select public.preview_grading_policy('27000000-0000-4000-8000-000000000001',true,0)$$,'P0001','Admin required','teachers cannot preview or edit policy settings');
select throws_ok($$insert into public.grading_policies(school_id,academic_year_id,version) values('17000000-0000-4000-8000-000000000001','27000000-0000-4000-8000-000000000001',2)$$,'42501',null,'direct policy insert is denied');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'status'),'PROVISIONAL','ungraded student gets provisional preview');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'unresolved_count')::int,1,'ungraded count is visible');
select is((select count(*)::int from public.student_scores),0,'preview never materializes zero scores');
select lives_ok($$select public.save_score_grid('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":795}]')$$,'save precise points fixture');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'raw_score')::numeric,79.5::numeric,'raw score retains decimal fraction');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'grade_value')::numeric,3.5::numeric,'no-rounding uses 79.5 for grade classification');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'ready')::boolean,true,'fully scored student is ready');
select throws_ok($$select public.transition_gradebook('a7000000-0000-4000-8000-000000000001','SUBMITTED',null)$$,'P0001',null,'one unresolved student blocks submission');
select is((select count(*)::int from public.final_results),0,'failed submission rolls back provisional snapshots');
reset role;
select is(app_private.grade_for_score(0),0::numeric,'grade boundary 0 gives 0');
select is(app_private.grade_for_score(49.999),0::numeric,'grade boundary 49.999 gives 0');
select is(app_private.grade_for_score(50),1::numeric,'grade boundary 50 gives 1');
select is(app_private.grade_for_score(54.999),1::numeric,'grade boundary 54.999 gives 1');
select is(app_private.grade_for_score(55),1.5::numeric,'grade boundary 55 gives 1.5');
select is(app_private.grade_for_score(60),2::numeric,'grade boundary 60 gives 2');
select is(app_private.grade_for_score(65),2.5::numeric,'grade boundary 65 gives 2.5');
select is(app_private.grade_for_score(70),3::numeric,'grade boundary 70 gives 3');
select is(app_private.grade_for_score(75),3.5::numeric,'grade boundary 75 gives 3.5');
select is(app_private.grade_for_score(79.999),3.5::numeric,'grade boundary 79.999 gives 3.5');
select is(app_private.grade_for_score(80),4::numeric,'grade boundary 80 gives 4');
select is(app_private.grade_for_score(100),4::numeric,'grade boundary 100 gives 4');

select is((app_private.exact_weighted_result('[{"earned":"1","applicable_max":"3","weight":60},{"earned":"1","applicable_max":"1","weight":40}]',false,0)->>'raw_score')::numeric,60::numeric,'recurring category fraction retains an exact boundary total');
select is((app_private.exact_weighted_result('[{"earned":"1","applicable_max":"3","weight":60},{"earned":"1","applicable_max":"1","weight":40}]',false,0)->>'grade_value')::numeric,2::numeric,'exact fraction boundary does not fall below grade 2');
select is((app_private.exact_weighted_result('[{"earned":"1","applicable_max":"3","weight":50},{"earned":"2","applicable_max":"3","weight":50}]',false,0)->>'grade_value')::numeric,1::numeric,'complementary recurring fractions classify an exact 50 boundary');
select is(app_private.grade_for_score(101),null::numeric,'score above standard 100 scale has no grade');
select is((app_private.calculate_course('a7000000-0000-4000-8000-000000000001',true,0)->'rows'->0->>'final_score')::numeric,80::numeric,'half-up 79.5 rounds to 80 at zero decimals');
select is((app_private.calculate_course('a7000000-0000-4000-8000-000000000001',true,0)->'rows'->0->>'grade_value')::numeric,4::numeric,'rounding occurs before classification');
update public.student_scores set score=799.95 where assessment_id='d7000000-0000-4000-8000-000000000001';
select is((app_private.calculate_course('a7000000-0000-4000-8000-000000000001',true,2)->'rows'->0->>'raw_score')::numeric,79.995::numeric,'intermediates are not rounded to two decimals');
select is((app_private.calculate_course('a7000000-0000-4000-8000-000000000001',true,2)->'rows'->0->>'final_score')::numeric,80::numeric,'half-up 79.995 rounds correctly at two decimals');
select is((app_private.calculate_course('a7000000-0000-4000-8000-000000000001',false,2)->'rows'->0->>'grade_value')::numeric,3.5::numeric,'rounding off does not round 79.995 to 80');
update public.student_scores set score=799.94 where assessment_id='d7000000-0000-4000-8000-000000000001';
select is((app_private.calculate_course('a7000000-0000-4000-8000-000000000001',true,2)->'rows'->0->>'final_score')::numeric,79.99::numeric,'below half rounds down');
update public.student_scores set score=794.5 where assessment_id='d7000000-0000-4000-8000-000000000001';
select is((app_private.calculate_course('a7000000-0000-4000-8000-000000000001',true,1)->'rows'->0->>'final_score')::numeric,79.5::numeric,'half-up works at one decimal');
update public.student_scores set score=795 where assessment_id='d7000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000002',true);
select public.save_score_grid('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"MISSING","score":null}]');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'status'),'PROVISIONAL','MISSING is provisional');
select is((select score_status from public.student_scores where assessment_id='d7000000-0000-4000-8000-000000000001'),'MISSING','preview preserves MISSING state');
select public.save_score_grid('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"ABSENT","score":null}]');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'status'),'PROVISIONAL','ABSENT is provisional');
select is((select score_status from public.student_scores where assessment_id='d7000000-0000-4000-8000-000000000001'),'ABSENT','preview preserves ABSENT state');
select public.save_score_grid('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"INCOMPLETE","score":null}]');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'status'),'PROVISIONAL','INCOMPLETE is provisional');
select is((select score_status from public.student_scores where assessment_id='d7000000-0000-4000-8000-000000000001'),'INCOMPLETE','preview preserves INCOMPLETE state');

select public.save_score_grid('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":795},{"enrollment_id":"97000000-0000-4000-8000-000000000002","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"EXEMPT","score":null}]');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->1->>'raw_score'),null::text,'all-exempt category has no fabricated zero');
select ok(public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->1->'issues' ? 'ALL_EXEMPT_CATEGORY','all-exempt category requires explicit resolution');
select throws_ok($$select public.transition_gradebook('a7000000-0000-4000-8000-000000000001','SUBMITTED',null)$$,'P0001',null,'all-exempt category blocks submission');
insert into public.assessment_categories(school_id,course_offering_id,name,weight_percent) values('17000000-0000-4000-8000-000000000001','a7000000-0000-4000-8000-000000000001','Empty weighted category',10);
select ok(public.review_course_results('a7000000-0000-4000-8000-000000000001')->'issues' ? 'EMPTY_CATEGORY','empty weighted category blocks results');
select ok(public.review_course_results('a7000000-0000-4000-8000-000000000001')->'issues' ? 'WEIGHTS_TOTAL','weights outside 100 percent block results');
delete from public.assessment_categories where name='Empty weighted category';
select public.quick_add_assessment('a7000000-0000-4000-8000-000000000001','c7000000-0000-4000-8000-000000000001','Exempt denominator',100);
select public.save_score_grid('a7000000-0000-4000-8000-000000000001',jsonb_build_array(jsonb_build_object('enrollment_id','97000000-0000-4000-8000-000000000001','assessment_id',a.id,'score_status','SCORED','score',79.5),jsonb_build_object('enrollment_id','97000000-0000-4000-8000-000000000002','assessment_id',a.id,'score_status','SCORED','score',80))) from public.assessments a where title='Exempt denominator';
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->1->>'raw_score')::numeric,80::numeric,'Exempt is removed from applicable maximum, not counted as zero');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'raw_score')::numeric,79.5::numeric,'points are combined within category before weighting');
insert into public.assessment_categories(id,school_id,course_offering_id,name,weight_percent) values('c7000000-0000-4000-8000-000000000002','17000000-0000-4000-8000-000000000001','a7000000-0000-4000-8000-000000000001','Weighted exam',30);
update public.assessment_categories set weight_percent=70 where id='c7000000-0000-4000-8000-000000000001';
select public.quick_add_assessment('a7000000-0000-4000-8000-000000000001','c7000000-0000-4000-8000-000000000002','Weighted assignment',100);
select public.save_score_grid('a7000000-0000-4000-8000-000000000001',jsonb_build_array(jsonb_build_object('enrollment_id','97000000-0000-4000-8000-000000000001','assessment_id',a.id,'score_status','SCORED','score',50),jsonb_build_object('enrollment_id','97000000-0000-4000-8000-000000000002','assessment_id',a.id,'score_status','SCORED','score',80))) from public.assessments a where title='Weighted assignment';
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'raw_score')::numeric,70.65::numeric,'70/30 weighted categories sum without intermediate rounding');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->1->>'raw_score')::numeric,80::numeric,'Exempt excludes only its own category denominator without weight redistribution');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'grade_value')::numeric,3::numeric,'weighted raw result controls grade');
update public.assessments set status='ARCHIVED' where title='Weighted assignment';
update public.assessment_categories set is_active=false where id='c7000000-0000-4000-8000-000000000002';
update public.assessment_categories set weight_percent=100 where id='c7000000-0000-4000-8000-000000000001';
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'raw_score')::numeric,79.5::numeric,'archived assignments and categories leave the active calculation');
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000001',true);
select is(jsonb_array_length(public.preview_grading_policy('27000000-0000-4000-8000-000000000001',true,0)->'changes'),1,'policy preview lists affected students');
select set_config('matchbox5c.preview',public.preview_grading_policy('27000000-0000-4000-8000-000000000001',true,0)->>'fingerprint',true);
select throws_ok($$select public.save_grading_policy('27000000-0000-4000-8000-000000000001',true,0,current_setting('matchbox5c.preview'),false)$$,'P0001','Used policy change requires confirmation','used-policy changes require explicit confirmation');
select throws_ok($$select public.save_grading_policy('27000000-0000-4000-8000-000000000001',true,0,'stale',true)$$,'P0001','Policy preview changed; preview again','stale preview cannot change a policy');
select public.save_score_grid('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":796}]');
select throws_ok($$select public.save_grading_policy('27000000-0000-4000-8000-000000000001',true,0,current_setting('matchbox5c.preview'),true)$$,'P0001','Policy preview changed; preview again','a real score edit after preview requires renewed review');
select public.save_score_grid('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":795}]');
select lives_ok($$select public.save_grading_policy('27000000-0000-4000-8000-000000000001',true,0,current_setting('matchbox5c.preview'),true)$$,'admin confirms new policy version');
select is((select max(version) from public.grading_policies),2,'policy creates a new immutable version');
select throws_ok($$update public.grading_policies set rounding_enabled=false$$,'42501',null,'admin cannot mutate policy records directly');
reset role;
select is((select count(*)::int from public.audit_events where table_name='grading_policies' and old_data->>'version'='1' and new_data->>'version'='2' and actor_user_id='07000000-0000-4000-8000-000000000001'),1,'policy audit includes previous/new settings and actor');
set local role authenticated;
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000002',true);
select lives_ok($$select public.transition_gradebook('a7000000-0000-4000-8000-000000000001','SUBMITTED',null)$$,'ready class can use existing submission API');
select is((select raw_score from public.final_results where raw_score<80 limit 1),79.5::numeric,'stored snapshot retains raw score independently of rounded score');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->>'frozen')::boolean,true,'submitted results use frozen snapshots');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'grade_value')::numeric,4::numeric,'submitted snapshot contains rounded grade');
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000001',true);
select is((public.preview_grading_policy('27000000-0000-4000-8000-000000000001',false,0)->>'preserved_courses')::int,1,'policy preview identifies frozen courses');
select lives_ok($$select public.save_grading_policy('27000000-0000-4000-8000-000000000001',false,0,public.preview_grading_policy('27000000-0000-4000-8000-000000000001',false,0)->>'fingerprint',true)$$,'future policy changes are versioned after submission');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->'policy'->>'version')::int,2,'submitted result retains original policy v2');
select is((select grade_value from public.final_results order by course_enrollment_id limit 1),4::numeric,'policy change never silently updates submitted results');
select lives_ok($$select public.transition_gradebook('a7000000-0000-4000-8000-000000000001','FINALIZED',null)$$,'finalization preserves submitted calculation');
select lives_ok($$select public.transition_gradebook('a7000000-0000-4000-8000-000000000001','LOCKED',null)$$,'existing locking API remains valid');
select is((public.review_course_results('a7000000-0000-4000-8000-000000000001')->'rows'->0->>'grade_value')::numeric,4::numeric,'locked review keeps historical grade');
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000003',true);
select throws_ok($$select public.review_course_results('a7000000-0000-4000-8000-000000000001')$$,'P0001','Not authorized','unassigned teacher cannot view results');
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000004',true);
select throws_ok($$select public.preview_grading_policy('27000000-0000-4000-8000-000000000001',true,0)$$,'P0001','Admin required','cross-school actor cannot change policy');
select is((select count(*)::int from public.grading_policies),0,'policy RLS prevents cross-school reads');
reset role;
select ok(not has_function_privilege('anon','public.review_course_results(uuid)','EXECUTE'),'anonymous result access revoked');
select ok(not has_function_privilege('authenticated','public.refresh_course_results(uuid)','EXECUTE'),'internal refresh remains private');
select ok(not has_schema_privilege('authenticated','app_private','USAGE'),'calculation internals are not exposed');
select * from finish();
rollback;
