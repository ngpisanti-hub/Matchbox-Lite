"use server";
import { revalidatePath } from "next/cache";
import { requireUserContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
export type SetupState = { error?: string; message?: string; savedAt?: string };
export async function changeSetup(
  _previous: SetupState,
  form: FormData,
): Promise<SetupState> {
  const context = await requireUserContext();
  const offering = String(form.get("offering_id") ?? "");
  const supabase = await createClient();
  const mode = String(form.get("mode"));
  try {
    const { data: editable, error: accessError } = await supabase.rpc(
      "can_edit_course",
      { p_course_offering_id: offering },
    );
    if (accessError || !editable)
      throw new Error("ไม่มีสิทธิ์แก้ไข หรือสมุดคะแนนดูได้อย่างเดียว");
    const title = String(form.get("name") ?? "").trim();
    const amount = Number(form.get("amount"));
    if (
      !title ||
      title.length > 200 ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      (Math.round(amount * 100) !== amount * 100 &&
        Math.abs(Math.round(amount * 100) - amount * 100) > 1e-8)
    )
      throw new Error("ระบุชื่อและจำนวนที่มากกว่า 0 (ทศนิยมไม่เกิน 2 ตำแหน่ง)");
    if (mode === "assignment") {
      const result = await supabase.rpc("quick_add_assessment", {
        p_course_offering_id: offering,
        p_category_id: String(form.get("category_id") ?? ""),
        p_title: title,
        p_max_score: amount,
      });
      if (result.error) throw result.error;
    } else if (mode === "category") {
      if (amount > 100) throw new Error("น้ำหนักต้องไม่เกิน 100%");
      const id = String(form.get("id") ?? "");
      const payload = { name: title, weight_percent: amount };
      const result = id
        ? await supabase
            .from("assessment_categories")
            .update(payload)
            .eq("id", id)
            .eq("school_id", context.school.id)
            .eq("course_offering_id", offering)
            .select("id")
            .single()
        : await supabase
            .from("assessment_categories")
            .insert({
              ...payload,
              school_id: context.school.id,
              course_offering_id: offering,
            })
            .select("id")
            .single();
      if (result.error) throw result.error;
    } else throw new Error("คำสั่งไม่ถูกต้อง");
    revalidatePath(`/classes/${offering}/scores`);
  revalidatePath(`/classes/${offering}/results`);
    revalidatePath(`/classes/${offering}/assessments`);
    return {
      message:
        mode === "assignment"
          ? "เพิ่มงานแล้ว เริ่มกรอกคะแนนได้ทันที"
          : "บันทึกหมวดแล้ว",
      savedAt: new Date().toISOString(),
    };
  } catch (e) {
    const raw =
      e instanceof Error
        ? e.message
        : typeof e === "object" && e && "message" in e
          ? String(e.message)
          : "";
    return {
      error: raw.includes("duplicate")
        ? "มีชื่อหมวดนี้แล้ว"
        : raw.includes("category must be active")
          ? "เลือกหมวดที่ใช้งานอยู่"
          : raw.includes("row-level")
            ? "ไม่มีสิทธิ์แก้ไขรายวิชานี้"
            : raw || "บันทึกไม่ได้ กรุณาตรวจสอบข้อมูล",
    };
  }
}
