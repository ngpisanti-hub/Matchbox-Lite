-- Cover Stage 4B foreign keys used by restrictive deletes and roster/history joins.
create index if not exists course_offerings_teacher_school_idx
  on public.course_offerings (teacher_id, school_id);
create index if not exists enrollment_history_year_school_idx
  on public.enrollment_history (academic_year_id, school_id);
create index if not exists enrollment_history_creator_idx
  on public.enrollment_history (created_by);
create index if not exists enrollment_history_enrollment_school_idx
  on public.enrollment_history (enrollment_id, school_id);
create index if not exists enrollment_history_section_school_idx
  on public.enrollment_history (section_id, school_id);
create index if not exists enrollment_history_student_school_idx
  on public.enrollment_history (student_id, school_id);
