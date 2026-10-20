"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUserContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";

function value(formData: FormData, key: string, label = key) {
  const result = String(formData.get(key) ?? "").trim();
  if (!result) throw new Error(`กรุณาระบุ${label}`);
  return result;
}

function positiveNumber(formData: FormData, key: string, label: string, maximum?: number) {
  const result = Number(value(formData, key, label));
  if (!Number.isFinite(result) || result <= 0 || (maximum !== undefined && result > maximum)) {
    throw new Error(`${label}ต้องมากกว่า 0${maximum ? ` และไม่เกิน ${maximum}` : ""}`);
  }
  return result;
}

function pathFor(offeringId: string) {
  return `/classes/${offeringId}/assessments`;
}

function databaseMessage(raw: string) {
  if (raw.includes("duplicate key")) return "มีชื่อรายการนี้อยู่แล้ว";
  if (raw.includes("exactly 100")) return "น้ำหนักหมวดที่ใช้งานต้องรวมกันเท่ากับ 100% ก่อนเปิดใช้งานงานวัดผล";
  if (raw.includes("within the offering semester")) return "วันที่วัดผลต้องอยู่ภายในภาคเรียนของรายวิชานี้";
  if (raw.includes("must be active")) return "เลือกได้เฉพาะหมวดคะแนนที่กำลังใช้งาน";
  if (raw.includes("DRAFT to ACTIVE")) return "สถานะต้องเปลี่ยนตามลำดับ ร่าง → ใช้งาน → เก็บถาวร";
  if (raw.includes("read-only")) return "รายการที่เก็บถาวรแล้วแก้ไขไม่ได้";
  if (raw.includes("after scores exist") || raw.includes("Scored assessments")) return "เปลี่ยนโครงสร้างคะแนนไม่ได้หลังจากมีการบันทึกคะแนนแล้ว";
  if (raw.includes("active assessments cannot")) return "หมวดนี้มีงานวัดผลที่ใช้งานอยู่ จึงเก็บถาวรไม่ได้";
  if (raw.includes("row-level security")) return "บัญชีนี้ไม่มีสิทธิ์แก้ไขรายวิชานี้ หรือสมุดคะแนนไม่ได้อยู่ในสถานะแก้ไขได้";
  return "บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง";
}

function finish(offeringId: string, kind: "success" | "error", message: string): never {
  redirect(`${pathFor(offeringId)}?${kind}=${encodeURIComponent(message)}`);
}

async function perform(
  offeringId: string,
  success: string,
  operation: () => PromiseLike<{ error: { message: string } | null }>,
) {
  let failure: string | null = null;
  try {
    const { error } = await operation();
    if (error) failure = databaseMessage(error.message);
  } catch (error) {
    failure = error instanceof Error ? error.message : "ข้อมูลไม่ถูกต้อง";
  }
  if (failure) finish(offeringId, "error", failure);
  revalidatePath(pathFor(offeringId));
  revalidatePath(`/classes/${offeringId}/scores`);
  revalidatePath(`/classes/${offeringId}/results`);
  revalidatePath(`/classes/${offeringId}`);
  finish(offeringId, "success", success);
}

export async function saveCategory(formData: FormData) {
  const context = await requireUserContext();
  const offeringId = value(formData, "course_offering_id", "รายวิชา");
  const id = String(formData.get("id") ?? "").trim();
  const supabase = await createClient();
  const payload = {
    school_id: context.school.id,
    course_offering_id: offeringId,
    name: value(formData, "name", "ชื่อหมวด"),
    weight_percent: positiveNumber(formData, "weight_percent", "น้ำหนัก", 100),
    sort_order: Number(formData.get("sort_order") ?? 1) || 1,
    is_active: String(formData.get("is_active") ?? "true") === "true",
  };
  await perform(offeringId, id ? "แก้ไขหมวดคะแนนแล้ว" : "เพิ่มหมวดคะแนนแล้ว", () => id
    ? supabase.from("assessment_categories").update(payload).eq("id", id).eq("school_id", context.school.id).eq("course_offering_id", offeringId)
    : supabase.from("assessment_categories").insert(payload));
}

export async function toggleCategory(formData: FormData) {
  const context = await requireUserContext();
  const offeringId = value(formData, "course_offering_id", "รายวิชา");
  const supabase = await createClient();
  const activate = value(formData, "activate") === "true";
  await perform(offeringId, activate ? "เปิดใช้หมวดคะแนนแล้ว" : "เก็บหมวดคะแนนแล้ว", () => supabase
    .from("assessment_categories")
    .update({ is_active: activate })
    .eq("id", value(formData, "id", "หมวดคะแนน"))
    .eq("school_id", context.school.id)
    .eq("course_offering_id", offeringId));
}

export async function saveAssessment(formData: FormData) {
  const context = await requireUserContext();
  const offeringId = value(formData, "course_offering_id", "รายวิชา");
  const id = String(formData.get("id") ?? "").trim();
  const supabase = await createClient();
  const payload = {
    school_id: context.school.id,
    course_offering_id: offeringId,
    category_id: value(formData, "category_id", "หมวดคะแนน"),
    title: value(formData, "title", "ชื่องานวัดผล"),
    max_score: positiveNumber(formData, "max_score", "คะแนนเต็ม"),
    assessment_date: String(formData.get("assessment_date") ?? "").trim() || null,
    sort_order: Number(formData.get("sort_order") ?? 1) || 1,
  };
  await perform(offeringId, id ? "แก้ไขงานวัดผลแล้ว" : "เพิ่มงานวัดผลฉบับร่างแล้ว", () => id
    ? supabase.from("assessments").update(payload).eq("id", id).eq("school_id", context.school.id).eq("course_offering_id", offeringId)
    : supabase.from("assessments").insert({ ...payload, status: "DRAFT" }));
}

export async function transitionAssessment(formData: FormData) {
  const context = await requireUserContext();
  const offeringId = value(formData, "course_offering_id", "รายวิชา");
  const target = value(formData, "target_status", "สถานะ") as "ACTIVE" | "ARCHIVED";
  if (!(["ACTIVE", "ARCHIVED"] as string[]).includes(target)) finish(offeringId, "error", "สถานะไม่ถูกต้อง");
  const supabase = await createClient();
  await perform(offeringId, target === "ACTIVE" ? "เปิดใช้งานงานวัดผลแล้ว" : "เก็บงานวัดผลถาวรแล้ว", () => supabase
    .from("assessments")
    .update({ status: target })
    .eq("id", value(formData, "id", "งานวัดผล"))
    .eq("school_id", context.school.id)
    .eq("course_offering_id", offeringId));
}

export async function moveAssessment(formData: FormData) {
  const context = await requireUserContext();
  const offeringId = value(formData, "course_offering_id", "รายวิชา");
  const id = value(formData, "id", "งานวัดผล");
  const direction = value(formData, "direction") === "up" ? -1 : 1;
  const supabase = await createClient();
  const { data, error } = await supabase.from("assessments").select("id, sort_order").eq("school_id", context.school.id).eq("course_offering_id", offeringId).order("sort_order").order("created_at");
  if (error) finish(offeringId, "error", databaseMessage(error.message));
  const index = (data ?? []).findIndex((item) => item.id === id);
  const adjacent = data?.[index + direction];
  const current = data?.[index];
  if (!current || !adjacent) finish(offeringId, "error", "ไม่สามารถเลื่อนรายการต่อไปได้");
  await perform(offeringId, "เรียงลำดับใหม่แล้ว", async () => {
    const first = await supabase.from("assessments").update({ sort_order: adjacent.sort_order }).eq("id", current.id).eq("school_id", context.school.id);
    if (first.error) return first;
    return supabase.from("assessments").update({ sort_order: current.sort_order }).eq("id", adjacent.id).eq("school_id", context.school.id);
  });
}
