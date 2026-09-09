-- Matchbox Lite — Stage 2 performance hardening

begin;

-- Cover every composite and actor foreign key reported by the hosted advisor.
create index assessment_categories_offering_school_idx
  on public.assessment_categories (course_offering_id, school_id);
create index assessments_category_offering_school_idx
  on public.assessments (category_id, course_offering_id, school_id);
create index assessments_offering_school_idx
  on public.assessments (course_offering_id, school_id);
create index course_enrollments_offering_school_idx
  on public.course_enrollments (course_offering_id, school_id);
create index course_enrollments_enrollment_school_idx
  on public.course_enrollments (enrollment_id, school_id);
create index course_offerings_section_school_idx
  on public.course_offerings (section_id, school_id);
create index course_offerings_subject_school_idx
  on public.course_offerings (subject_id, school_id);
create index course_offerings_term_school_idx
  on public.course_offerings (term_id, school_id);
create index enrollments_year_school_idx
  on public.enrollments (academic_year_id, school_id);
create index enrollments_section_school_idx
  on public.enrollments (section_id, school_id);
create index enrollments_student_school_idx
  on public.enrollments (student_id, school_id);
create index final_results_enrollment_offering_school_idx
  on public.final_results (course_enrollment_id, course_offering_id, school_id);
create index gradebook_history_actor_idx
  on public.gradebook_status_history (actor_user_id);
create index gradebook_history_gradebook_school_idx
  on public.gradebook_status_history (gradebook_id, school_id);
create index gradebooks_offering_school_idx
  on public.gradebooks (course_offering_id, school_id);
create index gradebooks_finalized_by_idx
  on public.gradebooks (finalized_by);
create index gradebooks_locked_by_idx
  on public.gradebooks (locked_by);
create index gradebooks_submitted_by_idx
  on public.gradebooks (submitted_by);
create index sections_grade_level_school_idx
  on public.sections (grade_level_id, school_id);
create index student_scores_assessment_offering_school_idx
  on public.student_scores (assessment_id, course_offering_id, school_id);
create index student_scores_enrollment_offering_school_idx
  on public.student_scores (course_enrollment_id, course_offering_id, school_id);
create index terms_year_school_idx
  on public.terms (academic_year_id, school_id);

-- FOR ALL also applies to SELECT. Split write policies by command so each table
-- has one permissive SELECT path while preserving the existing write rules.
drop policy memberships_admin_all on public.school_memberships;
create policy memberships_admin_insert on public.school_memberships
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy memberships_admin_update on public.school_memberships
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy memberships_admin_delete on public.school_memberships
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

drop policy academic_years_admin_all on public.academic_years;
create policy academic_years_admin_insert on public.academic_years
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy academic_years_admin_update on public.academic_years
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy academic_years_admin_delete on public.academic_years
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

drop policy terms_admin_all on public.terms;
create policy terms_admin_insert on public.terms
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy terms_admin_update on public.terms
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy terms_admin_delete on public.terms
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

drop policy grade_levels_admin_all on public.grade_levels;
create policy grade_levels_admin_insert on public.grade_levels
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy grade_levels_admin_update on public.grade_levels
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy grade_levels_admin_delete on public.grade_levels
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

drop policy sections_admin_all on public.sections;
create policy sections_admin_insert on public.sections
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy sections_admin_update on public.sections
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy sections_admin_delete on public.sections
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

drop policy subjects_admin_all on public.subjects;
create policy subjects_admin_insert on public.subjects
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy subjects_admin_update on public.subjects
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy subjects_admin_delete on public.subjects
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

drop policy students_admin_all on public.students;
create policy students_admin_insert on public.students
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy students_admin_update on public.students
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy students_admin_delete on public.students
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

drop policy enrollments_admin_all on public.enrollments;
create policy enrollments_admin_insert on public.enrollments
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy enrollments_admin_update on public.enrollments
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy enrollments_admin_delete on public.enrollments
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

drop policy course_offerings_admin_all on public.course_offerings;
create policy course_offerings_admin_insert on public.course_offerings
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy course_offerings_admin_update on public.course_offerings
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));
create policy course_offerings_admin_delete on public.course_offerings
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

drop policy course_enrollments_admin_all on public.course_enrollments;
create policy course_enrollments_admin_insert on public.course_enrollments
for insert to authenticated
with check (
  public.has_school_role(school_id, array['ADMIN']::text[])
  and public.can_edit_course(course_offering_id)
);
create policy course_enrollments_admin_update on public.course_enrollments
for update to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  and public.can_edit_course(course_offering_id)
)
with check (
  public.has_school_role(school_id, array['ADMIN']::text[])
  and public.can_edit_course(course_offering_id)
);
create policy course_enrollments_admin_delete on public.course_enrollments
for delete to authenticated
using (
  public.has_school_role(school_id, array['ADMIN']::text[])
  and public.can_edit_course(course_offering_id)
);

drop policy categories_edit_authorized on public.assessment_categories;
create policy categories_insert_authorized on public.assessment_categories
for insert to authenticated
with check (public.can_edit_course(course_offering_id));
create policy categories_update_authorized on public.assessment_categories
for update to authenticated
using (public.can_edit_course(course_offering_id))
with check (public.can_edit_course(course_offering_id));
create policy categories_delete_authorized on public.assessment_categories
for delete to authenticated
using (public.can_edit_course(course_offering_id));

drop policy assessments_edit_authorized on public.assessments;
create policy assessments_insert_authorized on public.assessments
for insert to authenticated
with check (public.can_edit_course(course_offering_id));
create policy assessments_update_authorized on public.assessments
for update to authenticated
using (public.can_edit_course(course_offering_id))
with check (public.can_edit_course(course_offering_id));
create policy assessments_delete_authorized on public.assessments
for delete to authenticated
using (public.can_edit_course(course_offering_id));

drop policy student_scores_edit_authorized on public.student_scores;
create policy student_scores_insert_authorized on public.student_scores
for insert to authenticated
with check (public.can_edit_course(course_offering_id));
create policy student_scores_update_authorized on public.student_scores
for update to authenticated
using (public.can_edit_course(course_offering_id))
with check (public.can_edit_course(course_offering_id));
create policy student_scores_delete_authorized on public.student_scores
for delete to authenticated
using (public.can_edit_course(course_offering_id));

commit;
