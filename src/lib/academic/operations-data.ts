import "server-only";

import { createClient } from "@/lib/supabase/server";

type Relation<T> = T | T[] | null;

type NamedYear = { id?: string; name: string };
type NamedSection = {
  id?: string;
  code: string;
  name_th: string;
  academic_year_id?: string;
  grade_level_id?: string;
  grade_levels?: Relation<{ id?: string; name_th: string }>;
};
type NamedStudent = { id?: string; student_code: string; title_th: string | null; first_name_th: string; last_name_th: string };
type NamedSubject = { id?: string; subject_code: string; name_th: string };
type NamedTeacher = {
  id?: string;
  teacher_code: string;
  title_th: string | null;
  first_name_th: string;
  last_name_th: string;
  display_name: string | null;
  profile_id: string | null;
};
type NamedTerm = {
  id?: string;
  name: string;
  term_number: number;
  academic_year_id: string;
  status?: string;
  academic_years?: Relation<NamedYear>;
};

export type EnrollmentRecord = {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  academicYearId: string;
  academicYear: string;
  sectionId: string;
  sectionCode: string;
  sectionName: string;
  enrollmentNumber: number | null;
  status: string;
  enrolledOn: string;
  withdrawnOn: string | null;
};

export type EnrollmentHistoryRecord = {
  id: string;
  studentCode: string;
  studentName: string;
  academicYear: string;
  sectionName: string;
  status: string;
  effectiveFrom: string;
  effectiveTo: string;
  changeType: string;
};

export type AcademicOption = {
  value: string;
  label: string;
  academicYearId?: string;
  gradeLevelId?: string;
  gradeLevelName?: string;
  status?: string;
};

export type OfferingRecord = {
  id: string;
  termId: string;
  termName: string;
  academicYearId: string;
  academicYear: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  sectionId: string;
  sectionCode: string;
  sectionName: string;
  gradeLevel: string;
  teacherId: string;
  teacherCode: string;
  teacherName: string;
  teacherLinked: boolean;
  status: string;
};

export type RosterStudent = {
  enrollmentId: string;
  enrollmentNumber: number | null;
  studentCode: string;
  studentName: string;
};

function one<T>(value: Relation<T>): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function fullName(person: { title_th?: string | null; first_name_th: string; last_name_th: string }) {
  return [person.title_th, person.first_name_th, person.last_name_th].filter(Boolean).join(" ");
}

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function loadAcademicOperationsSummary(schoolId: string) {
  const supabase = await createClient();
  const [enrollments, offerings, history] = await Promise.all([
    supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("school_id", schoolId).eq("status", "ACTIVE"),
    supabase.from("course_offerings").select("id", { count: "exact", head: true }).eq("school_id", schoolId).eq("status", "ACTIVE"),
    supabase.from("enrollment_history").select("id", { count: "exact", head: true }).eq("school_id", schoolId),
  ]);
  throwIfError(enrollments.error);
  throwIfError(offerings.error);
  throwIfError(history.error);
  return {
    activeEnrollments: enrollments.count ?? 0,
    activeOfferings: offerings.count ?? 0,
    historyRecords: history.count ?? 0,
  };
}

export async function loadEnrollmentWorkspace(schoolId: string) {
  const supabase = await createClient();
  const [enrollmentsResult, historyResult, studentsResult, yearsResult, sectionsResult] = await Promise.all([
    supabase
      .from("enrollments")
      .select("id, student_id, academic_year_id, section_id, enrollment_number, status, enrolled_on, withdrawn_on, students!inner(student_code, title_th, first_name_th, last_name_th), academic_years!inner(name), sections!inner(code, name_th)")
      .eq("school_id", schoolId),
    supabase
      .from("enrollment_history")
      .select("id, status, effective_from, effective_to, change_type, students!inner(student_code, title_th, first_name_th, last_name_th), academic_years!inner(name), sections!inner(name_th)")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false }),
    supabase.from("students").select("id, student_code, title_th, first_name_th, last_name_th").eq("school_id", schoolId).eq("status", "ACTIVE").order("student_code"),
    supabase.from("academic_years").select("id, name").eq("school_id", schoolId).neq("status", "CLOSED").order("start_date", { ascending: false }),
    supabase.from("sections").select("id, code, name_th, academic_year_id, grade_levels(name_th)").eq("school_id", schoolId).eq("is_active", true).order("code"),
  ]);

  for (const result of [enrollmentsResult, historyResult, studentsResult, yearsResult, sectionsResult]) throwIfError(result.error);

  const enrollmentRows = (enrollmentsResult.data ?? []) as unknown as Array<{
    id: string; student_id: string; academic_year_id: string; section_id: string; enrollment_number: number | null;
    status: string; enrolled_on: string; withdrawn_on: string | null;
    students: Relation<NamedStudent>; academic_years: Relation<NamedYear>; sections: Relation<NamedSection>;
  }>;
  const historyRows = (historyResult.data ?? []) as unknown as Array<{
    id: string; status: string; effective_from: string; effective_to: string; change_type: string;
    students: Relation<NamedStudent>; academic_years: Relation<NamedYear>; sections: Relation<{ name_th: string }>;
  }>;

  const enrollments = enrollmentRows.map((row) => {
    const student = one(row.students)!;
    const year = one(row.academic_years)!;
    const section = one(row.sections)!;
    return {
      id: row.id,
      studentId: row.student_id,
      studentCode: student.student_code,
      studentName: fullName(student),
      academicYearId: row.academic_year_id,
      academicYear: year.name,
      sectionId: row.section_id,
      sectionCode: section.code,
      sectionName: section.name_th,
      enrollmentNumber: row.enrollment_number,
      status: row.status,
      enrolledOn: row.enrolled_on,
      withdrawnOn: row.withdrawn_on,
    } satisfies EnrollmentRecord;
  }).sort((a, b) => a.sectionCode.localeCompare(b.sectionCode) || a.studentCode.localeCompare(b.studentCode));

  const history = historyRows.map((row) => {
    const student = one(row.students)!;
    return {
      id: row.id,
      studentCode: student.student_code,
      studentName: fullName(student),
      academicYear: one(row.academic_years)!.name,
      sectionName: one(row.sections)!.name_th,
      status: row.status,
      effectiveFrom: row.effective_from,
      effectiveTo: row.effective_to,
      changeType: row.change_type,
    } satisfies EnrollmentHistoryRecord;
  });

  const students = (studentsResult.data ?? []).map((student) => ({ value: student.id, label: `${student.student_code} — ${fullName(student)}` }));
  const years = (yearsResult.data ?? []).map((year) => ({ value: year.id, label: year.name }));
  const sections = ((sectionsResult.data ?? []) as unknown as NamedSection[]).map((section) => ({
    value: section.id!,
    label: `${section.code} — ${section.name_th}`,
    academicYearId: section.academic_year_id,
  }));

  return { enrollments, history, students, years, sections };
}

export async function loadOfferingWorkspace(schoolId: string) {
  const supabase = await createClient();
  const [offeringsResult, termsResult, sectionsResult, subjectsResult, teachersResult] = await Promise.all([
    supabase
      .from("course_offerings")
      .select("id, term_id, subject_id, section_id, teacher_id, status, terms!inner(name, term_number, academic_year_id, academic_years(name)), subjects!inner(subject_code, name_th), sections!inner(code, name_th, grade_levels(name_th)), teachers!inner(teacher_code, title_th, first_name_th, last_name_th, display_name, profile_id)")
      .eq("school_id", schoolId),
    supabase.from("terms").select("id, name, term_number, academic_year_id, status, academic_years(name)").eq("school_id", schoolId).neq("status", "CLOSED").order("start_date", { ascending: false }),
    supabase.from("sections").select("id, code, name_th, academic_year_id, grade_level_id, grade_levels(id, name_th)").eq("school_id", schoolId).eq("is_active", true).order("code"),
    supabase.from("subjects").select("id, subject_code, name_th").eq("school_id", schoolId).eq("is_active", true).order("subject_code"),
    supabase.from("teachers").select("id, teacher_code, title_th, first_name_th, last_name_th, display_name, profile_id").eq("school_id", schoolId).eq("is_active", true).order("teacher_code"),
  ]);
  for (const result of [offeringsResult, termsResult, sectionsResult, subjectsResult, teachersResult]) throwIfError(result.error);

  const rows = (offeringsResult.data ?? []) as unknown as Array<{
    id: string; term_id: string; subject_id: string; section_id: string; teacher_id: string; status: string;
    terms: Relation<NamedTerm>; subjects: Relation<NamedSubject>; sections: Relation<NamedSection>; teachers: Relation<NamedTeacher>;
  }>;
  const offerings = rows.map((row) => normalizeOffering(row)).sort((a, b) => a.sectionCode.localeCompare(b.sectionCode) || a.subjectCode.localeCompare(b.subjectCode));

  const terms = ((termsResult.data ?? []) as unknown as NamedTerm[]).map((term) => ({
    value: term.id!,
    label: `${one(term.academic_years)?.name ?? ""} · ${term.name}`,
    academicYearId: term.academic_year_id,
    status: term.status,
  }));
  const sections = ((sectionsResult.data ?? []) as unknown as NamedSection[]).map((section) => ({
    value: section.id!,
    label: `${section.code} — ${section.name_th}`,
    academicYearId: section.academic_year_id,
    gradeLevelId: section.grade_level_id,
    gradeLevelName: one(section.grade_levels)?.name_th ?? "—",
  }));
  const subjects = (subjectsResult.data ?? []).map((subject) => ({ value: subject.id, label: `${subject.subject_code} — ${subject.name_th}` }));
  const teachers = (teachersResult.data ?? []).map((teacher) => ({ value: teacher.id, label: `${teacher.teacher_code} — ${teacher.display_name || fullName(teacher)}` }));

  return { offerings, terms, sections, subjects, teachers };
}

function normalizeOffering(row: {
  id: string; term_id: string; subject_id: string; section_id: string; teacher_id: string; status: string;
  terms: Relation<NamedTerm>; subjects: Relation<NamedSubject>; sections: Relation<NamedSection>; teachers: Relation<NamedTeacher>;
}): OfferingRecord {
  const term = one(row.terms)!;
  const subject = one(row.subjects)!;
  const section = one(row.sections)!;
  const teacher = one(row.teachers)!;
  return {
    id: row.id,
    termId: row.term_id,
    termName: term.name,
    academicYearId: term.academic_year_id,
    academicYear: one(term.academic_years)?.name ?? "—",
    subjectId: row.subject_id,
    subjectCode: subject.subject_code,
    subjectName: subject.name_th,
    sectionId: row.section_id,
    sectionCode: section.code,
    sectionName: section.name_th,
    gradeLevel: one(section.grade_levels)?.name_th ?? "—",
    teacherId: row.teacher_id,
    teacherCode: teacher.teacher_code,
    teacherName: teacher.display_name || fullName(teacher),
    teacherLinked: Boolean(teacher.profile_id),
    status: row.status,
  };
}

export async function loadOfferingDetail(offeringId: string, schoolId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_offerings")
    .select("id, term_id, subject_id, section_id, teacher_id, status, terms!inner(name, term_number, academic_year_id, academic_years(name)), subjects!inner(subject_code, name_th), sections!inner(code, name_th, grade_levels(name_th)), teachers!inner(teacher_code, title_th, first_name_th, last_name_th, display_name, profile_id)")
    .eq("id", offeringId)
    .eq("school_id", schoolId)
    .maybeSingle();
  throwIfError(error);
  if (!data) return null;

  const offering = normalizeOffering(data as unknown as Parameters<typeof normalizeOffering>[0]);
  const { data: enrollmentRows, error: rosterError } = await supabase
    .from("enrollments")
    .select("id, enrollment_number, students!inner(student_code, title_th, first_name_th, last_name_th)")
    .eq("school_id", schoolId)
    .eq("academic_year_id", offering.academicYearId)
    .eq("section_id", offering.sectionId)
    .eq("status", "ACTIVE");
  throwIfError(rosterError);

  const roster = ((enrollmentRows ?? []) as unknown as Array<{ id: string; enrollment_number: number | null; students: Relation<NamedStudent> }>).map((row) => {
    const student = one(row.students)!;
    return {
      enrollmentId: row.id,
      enrollmentNumber: row.enrollment_number,
      studentCode: student.student_code,
      studentName: fullName(student),
    } satisfies RosterStudent;
  }).sort((a, b) => (a.enrollmentNumber ?? 9999) - (b.enrollmentNumber ?? 9999) || a.studentCode.localeCompare(b.studentCode));

  return { offering, roster };
}

export async function loadTeacherOfferings(schoolId: string) {
  const { offerings } = await loadOfferingWorkspace(schoolId);
  return offerings;
}
