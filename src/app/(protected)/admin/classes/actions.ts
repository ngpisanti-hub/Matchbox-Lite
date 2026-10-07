"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";

function text(formData: FormData, key: string, label = key) {
  const result = String(formData.get(key) ?? "").trim();
  if (!result) throw new Error(`กรุณาระบุ${label}`);
  return result;
}

function optionalNumber(formData: FormData, key: string) {
  const raw = String(formData.get(key) ?? "").trim();
  if (!raw) return null;
  const result = Number(raw);
  if (!Number.isInteger(result) || result < 1) throw new Error("เลขที่ต้องเป็นจำนวนเต็มมากกว่า 0");
  return result;
}

function message(error: string) {
  if (error.includes("duplicate key")) return "มีรายการนี้อยู่แล้ว (นักเรียนหนึ่งคนอยู่ได้หนึ่งห้องต่อปี และหนึ่งวิชามีได้หนึ่งรายการต่อห้อง/ภาคเรียน)";
  if (error.includes("same academic year") || error.includes("selected academic year")) return "ภาคเรียน ห้อง และปีการศึกษาต้องเป็นปีเดียวกัน";
  if (error.includes("active in the school")) return "เลือกได้เฉพาะครูที่ยังใช้งานอยู่";
  if (error.includes("open academic year") || error.includes("open term")) return "เพิ่มรายการใหม่ได้เฉพาะปีการศึกษา/ภาคเรียนและข้อมูลอ้างอิงที่ยังเปิดใช้งาน";
  if (error.includes("within the academic year") || error.includes("effective date")) return "วันที่ต้องอยู่ในช่วงปีการศึกษาและไม่ก่อนวันที่เริ่มเรียน";
  if (error.includes("row-level security")) return "บัญชีนี้ไม่มีสิทธิ์แก้ไขข้อมูลดังกล่าว";
  return "บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง";
}

function go(path: string, kind: "success" | "error", detail: string): never {
  redirect(`${path}?${kind}=${encodeURIComponent(detail)}`);
}

async function run(path: string, success: string, operation: () => PromiseLike<{ error: { message: string } | null }>) {
  let failure: string | null = null;
  try {
    const { error } = await operation();
    if (error) failure = message(error.message);
  } catch (error) {
    failure = error instanceof Error ? error.message : "ข้อมูลไม่ถูกต้อง";
  }
  if (failure) go(path, "error", failure);
  revalidatePath(path);
  revalidatePath("/admin/classes");
  go(path, "success", success);
}

export async function createEnrollment(formData: FormData) {
  const context = await requireRole("ADMIN");
  const supabase = await createClient();
  await run("/admin/enrollments", "เพิ่มนักเรียนเข้าห้องแล้ว", () => supabase.from("enrollments").insert({
    school_id: context.school.id,
    student_id: text(formData, "student_id", "นักเรียน"),
    academic_year_id: text(formData, "academic_year_id", "ปีการศึกษา"),
    section_id: text(formData, "section_id", "ห้องเรียน"),
    enrollment_number: optionalNumber(formData, "enrollment_number"),
    enrolled_on: text(formData, "enrolled_on", "วันที่เริ่มเรียน"),
    status: "ACTIVE",
  }));
}

export async function transferEnrollment(formData: FormData) {
  await requireRole("ADMIN");
  const supabase = await createClient();
  await run("/admin/enrollments", "ย้ายห้องและบันทึกประวัติแล้ว", () => supabase.rpc("transfer_student_enrollment", {
    p_enrollment_id: text(formData, "enrollment_id", "รายการนักเรียน"),
    p_new_section_id: text(formData, "section_id", "ห้องใหม่"),
    p_effective_date: text(formData, "effective_date", "วันที่มีผล"),
    p_new_enrollment_number: optionalNumber(formData, "enrollment_number"),
  }));
}

export async function closeEnrollment(formData: FormData) {
  await requireRole("ADMIN");
  const supabase = await createClient();
  await run("/admin/enrollments", "ปิดสถานะและบันทึกประวัติแล้ว", () => supabase.rpc("close_student_enrollment", {
    p_enrollment_id: text(formData, "enrollment_id", "รายการนักเรียน"),
    p_effective_date: text(formData, "effective_date", "วันที่มีผล"),
    p_target_status: text(formData, "target_status", "สถานะ"),
  }));
}

export async function saveCourseOffering(formData: FormData) {
  const context = await requireRole("ADMIN");
  const supabase = await createClient();
  const teacherId = text(formData, "teacher_id", "ครูผู้สอน");
  const { data: teacher, error: teacherError } = await supabase
    .from("teachers")
    .select("profile_id")
    .eq("id", teacherId)
    .eq("school_id", context.school.id)
    .eq("is_active", true)
    .maybeSingle();
  if (teacherError || !teacher) go("/admin/offerings", "error", "ไม่พบครูที่ยังใช้งานอยู่");

  const id = String(formData.get("id") ?? "").trim();
  const payload = {
    school_id: context.school.id,
    term_id: text(formData, "term_id", "ภาคเรียน"),
    section_id: text(formData, "section_id", "ห้องเรียน"),
    subject_id: text(formData, "subject_id", "รายวิชา"),
    teacher_id: teacherId,
    teacher_user_id: teacher.profile_id,
    status: "ACTIVE",
  };
  await run("/admin/offerings", id ? "แก้ไขรายวิชาที่เปิดสอนแล้ว" : "เปิดรายวิชาแล้ว", () => id
    ? supabase.from("course_offerings").update(payload).eq("id", id).eq("school_id", context.school.id)
    : supabase.from("course_offerings").insert(payload));
}

function uniqueFormValues(formData: FormData, key: string) {
  return [...new Set(formData.getAll(key).map((item) => String(item).trim()).filter(Boolean))];
}

export async function createCourseOfferingsBatch(formData: FormData) {
  const context = await requireRole("ADMIN");
  const supabase = await createClient();
  const path = "/admin/offerings";
  const termId = text(formData, "term_id", "ภาคเรียน");
  const sectionIds = uniqueFormValues(formData, "section_ids");
  const subjectIds = formData.getAll("subject_ids").map((item) => String(item).trim());
  const teacherIds = formData.getAll("teacher_ids").map((item) => String(item).trim());

  if (!sectionIds.length) go(path, "error", "เลือกอย่างน้อยหนึ่งห้องเรียน");
  if (!subjectIds.length || subjectIds.length !== teacherIds.length) {
    go(path, "error", "เพิ่มรายวิชาและครูผู้สอนอย่างน้อยหนึ่งคู่");
  }

  const assignments = subjectIds.map((subjectId, index) => ({
    subjectId,
    teacherId: teacherIds[index],
  }));
  if (assignments.some((item) => !item.subjectId || !item.teacherId)) {
    go(path, "error", "เลือกรายวิชาและครูให้ครบทุกรายการ");
  }
  if (new Set(subjectIds).size !== subjectIds.length) {
    go(path, "error", "รายวิชาเดียวกันเลือกได้หนึ่งครั้งต่อชุด");
  }
  if (assignments.length * sectionIds.length > 300) {
    go(path, "error", "หนึ่งชุดสร้างได้ไม่เกิน 300 รายการ กรุณาแบ่งเป็นสองชุด");
  }

  const distinctTeacherIds = [...new Set(teacherIds)];
  const [termResult, sectionsResult, subjectsResult, teachersResult] = await Promise.all([
    supabase.from("terms").select("id, academic_year_id, status").eq("id", termId).eq("school_id", context.school.id).maybeSingle(),
    supabase.from("sections").select("id, academic_year_id").eq("school_id", context.school.id).eq("is_active", true).in("id", sectionIds),
    supabase.from("subjects").select("id").eq("school_id", context.school.id).eq("is_active", true).in("id", subjectIds),
    supabase.from("teachers").select("id, profile_id").eq("school_id", context.school.id).eq("is_active", true).in("id", distinctTeacherIds),
  ]);

  const lookupError = termResult.error || sectionsResult.error || subjectsResult.error || teachersResult.error;
  if (lookupError) go(path, "error", message(lookupError.message));
  if (!termResult.data || termResult.data.status === "CLOSED") go(path, "error", "ภาคเรียนนี้ไม่เปิดใช้งานแล้ว");
  const termAcademicYearId = termResult.data.academic_year_id;
  if ((sectionsResult.data ?? []).length !== sectionIds.length) go(path, "error", "มีห้องเรียนที่ไม่พร้อมใช้งาน");
  if ((subjectsResult.data ?? []).length !== subjectIds.length) go(path, "error", "มีรายวิชาที่ไม่พร้อมใช้งาน");
  if ((teachersResult.data ?? []).length !== distinctTeacherIds.length) go(path, "error", "มีครูผู้สอนที่ไม่พร้อมใช้งาน");
  if ((sectionsResult.data ?? []).some((section) => section.academic_year_id !== termAcademicYearId)) {
    go(path, "error", "ห้องเรียนและภาคเรียนต้องอยู่ในปีการศึกษาเดียวกัน");
  }

  const teacherProfiles = new Map((teachersResult.data ?? []).map((teacher) => [teacher.id, teacher.profile_id]));
  const { data: existing, error: existingError } = await supabase
    .from("course_offerings")
    .select("term_id, section_id, subject_id")
    .eq("school_id", context.school.id)
    .eq("term_id", termId)
    .in("section_id", sectionIds)
    .in("subject_id", subjectIds);
  if (existingError) go(path, "error", message(existingError.message));

  const existingKeys = new Set((existing ?? []).map((item) => `${item.section_id}:${item.subject_id}`));
  const rows = assignments.flatMap((assignment) => sectionIds
    .filter((sectionId) => !existingKeys.has(`${sectionId}:${assignment.subjectId}`))
    .map((sectionId) => ({
      school_id: context.school.id,
      term_id: termId,
      section_id: sectionId,
      subject_id: assignment.subjectId,
      teacher_id: assignment.teacherId,
      teacher_user_id: teacherProfiles.get(assignment.teacherId) ?? null,
      status: "ACTIVE",
    })));

  const skipped = assignments.length * sectionIds.length - rows.length;
  if (!rows.length) go(path, "success", `ไม่มีรายการใหม่ · ข้ามรายการที่มีอยู่แล้ว ${skipped} รายการ`);

  const { error } = await supabase.from("course_offerings").insert(rows);
  if (error) go(path, "error", message(error.message));

  revalidatePath(path);
  revalidatePath("/admin/classes");
  const skippedMessage = skipped ? ` · ข้ามรายการที่มีอยู่แล้ว ${skipped} รายการ` : "";
  go(path, "success", `สร้างรายวิชาที่เปิดสอน ${rows.length} รายการ${skippedMessage}`);
}

export async function archiveCourseOffering(formData: FormData) {
  const context = await requireRole("ADMIN");
  const supabase = await createClient();
  await run("/admin/offerings", "เก็บรายวิชาเข้าคลังแล้ว โดยยังคงประวัติเดิม", () => supabase
    .from("course_offerings")
    .update({ status: "ARCHIVED" })
    .eq("id", text(formData, "id", "รายวิชา"))
    .eq("school_id", context.school.id));
}
