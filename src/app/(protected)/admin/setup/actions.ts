"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/context";
import { isSetupModuleKey, setupModules, type SetupModuleKey } from "@/lib/admin/setup-config";
import { createClient } from "@/lib/supabase/server";

function value(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function nullable(formData: FormData, key: string) {
  const result = value(formData, key);
  return result || null;
}

function positiveInteger(formData: FormData, key: string, label: string) {
  const result = Number(value(formData, key));
  if (!Number.isInteger(result) || result < 1) {
    throw new Error(`${label}ต้องเป็นจำนวนเต็มมากกว่า 0`);
  }
  return result;
}

function booleanValue(formData: FormData, key: string) {
  return value(formData, key) === "true";
}

function requireText(formData: FormData, key: string, label: string) {
  const result = value(formData, key);
  if (!result) {
    throw new Error(`กรุณากรอก${label}`);
  }
  return result;
}

function validateDates(startDate: string, endDate: string) {
  if (endDate < startDate) {
    throw new Error("วันสิ้นสุดต้องไม่อยู่ก่อนวันเริ่มต้น");
  }
}

function databaseMessage(message: string) {
  if (message.includes("duplicate key")) return "ข้อมูลรหัส ลำดับ หรือชื่อรายการนี้มีอยู่แล้ว";
  if (message.includes("one_active")) return "โรงเรียนกำหนดสถานะใช้งานได้ครั้งละหนึ่งรายการเท่านั้น";
  if (message.includes("Term dates")) return "ช่วงวันที่ของภาคเรียนต้องอยู่ภายในปีการศึกษา";
  if (message.includes("foreign key")) return "รายการนี้ถูกใช้งานอยู่ จึงไม่สามารถลบหรือเปลี่ยนการอ้างอิงได้";
  if (message.includes("Student code")) return "รหัสนักเรียนเป็นรหัสถาวรและแก้ไขไม่ได้";
  return "ไม่สามารถบันทึกข้อมูลได้ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง";
}

function destination(moduleKey: SetupModuleKey, kind: "success" | "error", message: string) {
  return `/admin/setup/${moduleKey}?${kind}=${encodeURIComponent(message)}`;
}

export async function saveSetupRecord(formData: FormData) {
  const rawModule = value(formData, "module");
  if (!isSetupModuleKey(rawModule)) redirect("/admin");

  const moduleKey = rawModule;
  const id = value(formData, "id");
  const context = await requireRole("ADMIN");
  const supabase = await createClient();
  let error: { message: string } | null = null;
  let validationError: string | null = null;

  try {
    if (moduleKey === "academic-years") {
      const startDate = requireText(formData, "start_date", "วันเริ่มต้น");
      const endDate = requireText(formData, "end_date", "วันสิ้นสุด");
      validateDates(startDate, endDate);
      const payload = {
        school_id: context.school.id,
        name: requireText(formData, "name", "ชื่อปีการศึกษา"),
        start_date: startDate,
        end_date: endDate,
        status: requireText(formData, "status", "สถานะ"),
      };
      const result = id
        ? await supabase.from("academic_years").update(payload).eq("id", id).eq("school_id", context.school.id)
        : await supabase.from("academic_years").insert(payload);
      error = result.error;
    } else if (moduleKey === "terms") {
      const startDate = requireText(formData, "start_date", "วันเริ่มต้น");
      const endDate = requireText(formData, "end_date", "วันสิ้นสุด");
      validateDates(startDate, endDate);
      const payload = {
        school_id: context.school.id,
        academic_year_id: requireText(formData, "academic_year_id", "ปีการศึกษา"),
        name: requireText(formData, "name", "ชื่อภาคเรียน"),
        term_number: positiveInteger(formData, "term_number", "ลำดับภาคเรียน"),
        start_date: startDate,
        end_date: endDate,
        status: requireText(formData, "status", "สถานะ"),
      };
      const result = id
        ? await supabase.from("terms").update(payload).eq("id", id).eq("school_id", context.school.id)
        : await supabase.from("terms").insert(payload);
      error = result.error;
    } else if (moduleKey === "grade-levels") {
      const payload = {
        school_id: context.school.id,
        code: requireText(formData, "code", "รหัสระดับชั้น").toUpperCase(),
        name_th: requireText(formData, "name_th", "ชื่อภาษาไทย"),
        name_en: nullable(formData, "name_en"),
        sort_order: positiveInteger(formData, "sort_order", "ลำดับแสดงผล"),
        is_active: booleanValue(formData, "is_active"),
      };
      const result = id
        ? await supabase.from("grade_levels").update(payload).eq("id", id).eq("school_id", context.school.id)
        : await supabase.from("grade_levels").insert(payload);
      error = result.error;
    } else if (moduleKey === "sections") {
      const payload = {
        school_id: context.school.id,
        academic_year_id: requireText(formData, "academic_year_id", "ปีการศึกษา"),
        grade_level_id: requireText(formData, "grade_level_id", "ระดับชั้น"),
        code: requireText(formData, "code", "รหัสห้อง").toUpperCase(),
        name_th: requireText(formData, "name_th", "ชื่อห้อง"),
        is_active: booleanValue(formData, "is_active"),
      };
      const result = id
        ? await supabase.from("sections").update(payload).eq("id", id).eq("school_id", context.school.id)
        : await supabase.from("sections").insert(payload);
      error = result.error;
    } else if (moduleKey === "subjects") {
      const payload = {
        school_id: context.school.id,
        subject_code: requireText(formData, "subject_code", "รหัสวิชา").toUpperCase(),
        name_th: requireText(formData, "name_th", "ชื่อภาษาไทย"),
        name_en: nullable(formData, "name_en"),
        is_active: booleanValue(formData, "is_active"),
      };
      const result = id
        ? await supabase.from("subjects").update(payload).eq("id", id).eq("school_id", context.school.id)
        : await supabase.from("subjects").insert(payload);
      error = result.error;
    } else if (moduleKey === "teachers") {
      const payload = {
        school_id: context.school.id,
        teacher_code: requireText(formData, "teacher_code", "รหัสครู").toUpperCase(),
        title_th: nullable(formData, "title_th"),
        first_name_th: requireText(formData, "first_name_th", "ชื่อ"),
        last_name_th: requireText(formData, "last_name_th", "นามสกุล"),
        display_name: nullable(formData, "display_name"),
        is_active: booleanValue(formData, "is_active"),
      };
      const result = id
        ? await supabase.from("teachers").update(payload).eq("id", id).eq("school_id", context.school.id)
        : await supabase.from("teachers").insert(payload);
      error = result.error;
    } else {
      const basePayload = {
        school_id: context.school.id,
        title_th: nullable(formData, "title_th"),
        first_name_th: requireText(formData, "first_name_th", "ชื่อ"),
        last_name_th: requireText(formData, "last_name_th", "นามสกุล"),
        nickname_th: nullable(formData, "nickname_th"),
        gender: nullable(formData, "gender"),
        status: requireText(formData, "status", "สถานะ"),
      };
      const result = id
        ? await supabase.from("students").update(basePayload).eq("id", id).eq("school_id", context.school.id)
        : await supabase.from("students").insert({
            ...basePayload,
            student_code: requireText(formData, "student_code", "รหัสนักเรียน"),
          });
      error = result.error;
    }
  } catch (caught) {
    validationError = caught instanceof Error ? caught.message : "ข้อมูลไม่ถูกต้อง";
  }

  if (validationError) {
    redirect(destination(moduleKey, "error", validationError));
  }

  if (error) {
    redirect(destination(moduleKey, "error", databaseMessage(error.message)));
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/setup/${moduleKey}`);
  redirect(destination(moduleKey, "success", id ? "บันทึกการแก้ไขแล้ว" : `เพิ่ม${setupModules[moduleKey].singular}แล้ว`));
}

export async function deleteSetupRecord(formData: FormData) {
  const rawModule = value(formData, "module");
  if (!isSetupModuleKey(rawModule)) redirect("/admin");
  const moduleKey = rawModule;
  const id = requireText(formData, "id", "รายการ");
  const context = await requireRole("ADMIN");
  const supabase = await createClient();
  const table = setupModules[moduleKey].table;

  const { error } = await supabase.from(table).delete().eq("id", id).eq("school_id", context.school.id);
  if (error) {
    redirect(destination(moduleKey, "error", databaseMessage(error.message)));
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/setup/${moduleKey}`);
  redirect(destination(moduleKey, "success", "ลบรายการที่ยังไม่ถูกใช้งานแล้ว"));
}
