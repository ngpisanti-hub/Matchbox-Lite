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


insert into public.subjects(id,school_id,subject_code,name_th) values('67000000-0000-4000-8000-000000000002','17000000-0000-4000-8000-000000000001','TEST2','Default setup test');
insert into public.course_offerings(id,school_id,term_id,subject_id,section_id,teacher_id,teacher_user_id)
values('a7000000-0000-4000-8000-000000000002','17000000-0000-4000-8000-000000000001','37000000-0000-4000-8000-000000000001','67000000-0000-4000-8000-000000000002','57000000-0000-4000-8000-000000000001','77000000-0000-4000-8000-000000000001','07000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000002',true);
select lives_ok($$select public.ensure_classwork_category('a7000000-0000-4000-8000-000000000002')$$,'empty setup receives default Classwork');
select is((select weight_percent from public.assessment_categories where course_offering_id='a7000000-0000-4000-8000-000000000002'),100.00::numeric,'default Classwork starts at 100 percent');
select lives_ok($$select public.ensure_classwork_category('a7000000-0000-4000-8000-000000000002')$$,'default initializer can be retried');
select is((select count(*)::int from public.assessment_categories where course_offering_id='a7000000-0000-4000-8000-000000000002'),1,'default retry creates no duplicate category');
select lives_ok($$select public.ensure_classwork_category('a7000000-0000-4000-8000-000000000001')$$,'default initialization preserves existing categories');
select is((select count(*)::int from public.assessment_categories where course_offering_id='a7000000-0000-4000-8000-000000000001'),1,'existing category not duplicated');
select lives_ok($$update public.assessment_categories set weight_percent=70 where id='c7000000-0000-4000-8000-000000000001'$$,'weights may be incomplete before scores');
select lives_ok($$select public.quick_add_assessment('a7000000-0000-4000-8000-000000000001','c7000000-0000-4000-8000-000000000001','Quick Add',15)$$,'quick add works without 100 percent weights');
select is((select status from public.assessments where title='Quick Add'),'ACTIVE','quick add immediately scoreable');
select is((select assessment_date from public.assessments where title='Quick Add'),null::date,'quick add date is optional');
select lives_ok($$select public.save_score_grid('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":12}]')$$,'scores can be entered before weight configuration');
select lives_ok($$update public.assessment_categories set weight_percent=80 where id='c7000000-0000-4000-8000-000000000001'$$,'weights remain configurable after scores');
reset role;
create temporary table audit_before as select count(*)::int n from public.audit_events where table_name='student_scores';
set local role authenticated;
select lives_ok($$select public.save_score_grid('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":12}]')$$,'same score can be saved again safely');
reset role;
select is((select count(*)::int from public.audit_events where table_name='student_scores'),(select n from audit_before),'identical score save creates no extra score audit');
set local role authenticated;
select throws_ok($$select public.import_score_cells('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000001","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":13,"expected_version":null,"expected_status":null,"expected_score":null,"max_score":20,"category_id":"c7000000-0000-4000-8000-000000000001"}]')$$,'P0001','Import changed; refresh preview','stale preview cannot overwrite newer online score');
select lives_ok($$select public.import_score_cells('a7000000-0000-4000-8000-000000000001',jsonb_build_array(jsonb_build_object('enrollment_id','97000000-0000-4000-8000-000000000001','assessment_id',ss.assessment_id,'score_status','SCORED','score',13,'expected_version',ss.updated_at,'expected_status',ss.score_status,'expected_score',ss.score,'max_score',20,'category_id','c7000000-0000-4000-8000-000000000001'))) from public.student_scores ss where assessment_id='d7000000-0000-4000-8000-000000000001'$$,'confirmed current preview imports atomically');
select is((select score from public.student_scores where assessment_id='d7000000-0000-4000-8000-000000000001'),13.00::numeric,'confirmed import saves exact score');
select throws_ok($$select public.import_score_cells('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000002","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":14,"expected_version":null,"expected_status":null,"expected_score":null,"max_score":30,"category_id":"c7000000-0000-4000-8000-000000000001"}]')$$,'P0001','Import changed; refresh preview','assignment configuration change requires new preview');
select throws_ok($$select public.import_score_cells('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000002","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":30,"expected_version":null,"expected_status":null,"expected_score":null,"max_score":20,"category_id":"c7000000-0000-4000-8000-000000000001"}]')$$,'P0001',null,'import rejects score beyond maximum at database boundary');
select is((select count(*)::int from public.student_scores),1,'invalid import never partially writes');
reset role;
update public.enrollments set status='WITHDRAWN',withdrawn_on='2026-10-01' where id='97000000-0000-4000-8000-000000000002';
set local role authenticated;
select throws_ok($$select public.import_score_cells('a7000000-0000-4000-8000-000000000001','[{"enrollment_id":"97000000-0000-4000-8000-000000000002","assessment_id":"d7000000-0000-4000-8000-000000000001","score_status":"SCORED","score":14,"expected_version":null,"expected_status":null,"expected_score":null,"max_score":20,"category_id":"c7000000-0000-4000-8000-000000000001"}]')$$,'P0001','Import changed; refresh preview','student withdrawal after preview rejects import');
select lives_ok($$insert into public.score_templates(school_id,course_offering_id,manifest) values('17000000-0000-4000-8000-000000000001','a7000000-0000-4000-8000-000000000001','{}')$$,'assigned teacher can register template');
select throws_ok($$update public.score_templates set manifest='{}'$$,'42501',null,'export snapshots are immutable');
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000003',true);
select is((select count(*)::int from public.score_templates),0,'unassigned teachers cannot read exported roster');
select throws_ok($$select public.quick_add_assessment('a7000000-0000-4000-8000-000000000001','c7000000-0000-4000-8000-000000000001','No',15)$$,'P0001',null,'unassigned teachers cannot quick add');
select throws_ok($$select public.import_score_cells('a7000000-0000-4000-8000-000000000001','[]')$$,'P0001',null,'unassigned teachers cannot import');
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000004',true);
select is((select count(*)::int from public.score_templates),0,'cross-school actors cannot read templates');
select throws_ok($$select public.ensure_classwork_category('a7000000-0000-4000-8000-000000000001')$$,'P0001',null,'cross-school actors cannot initialize setup');
reset role;
-- Resolve the readiness of this synthetic class before testing frozen writes.
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000002',true);
update public.assessment_categories set weight_percent=100 where id='c7000000-0000-4000-8000-000000000001';
select public.save_score_grid('a7000000-0000-4000-8000-000000000001',
(select jsonb_agg(jsonb_build_object('enrollment_id',e.id,'assessment_id',a.id,'score_status','SCORED','score',0))
from public.enrollments e cross join public.assessments a where e.id='97000000-0000-4000-8000-000000000001'
and a.course_offering_id='a7000000-0000-4000-8000-000000000001' and a.status='ACTIVE'));
update public.gradebooks set status='SUBMITTED' where course_offering_id='a7000000-0000-4000-8000-000000000001';
update public.assessment_categories set weight_percent=80 where id='c7000000-0000-4000-8000-000000000001';
select throws_ok($$update public.gradebooks set status='FINALIZED' where course_offering_id='a7000000-0000-4000-8000-000000000001'$$,'P0001',null,'finalization requires exactly 100 percent weights');
update public.gradebooks set status='LOCKED' where course_offering_id='a7000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','07000000-0000-4000-8000-000000000002',true);
select throws_ok($$select public.import_score_cells('a7000000-0000-4000-8000-000000000001','[]')$$,'P0001',null,'locked gradebooks reject imports');
select throws_ok($$select public.quick_add_assessment('a7000000-0000-4000-8000-000000000001','c7000000-0000-4000-8000-000000000001','Locked',15)$$,'P0001',null,'locked gradebooks reject quick add');
reset role;
select ok(not has_function_privilege('anon','public.import_score_cells(uuid,jsonb)','EXECUTE'),'anonymous import revoked');
select ok(not has_function_privilege('anon','public.quick_add_assessment(uuid,uuid,text,numeric)','EXECUTE'),'anonymous quick add revoked');
select * from finish();
rollback;
