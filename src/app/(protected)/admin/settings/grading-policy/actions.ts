"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import type { PolicyPreview } from "@/lib/academic/results";
export type PolicyState = {
  preview?: PolicyPreview;
  error?: string;
  message?: string;
};
export async function changeGradingPolicy(
  _previous: PolicyState,
  form: FormData,
): Promise<PolicyState> {
  await requireRole("ADMIN");
  const year = String(form.get("academic_year_id") ?? "");
  const enabled = form.get("rounding_enabled") === "yes";
  const rawPlaces = String(form.get("decimal_places") ?? "");
  const places = Number(rawPlaces);
  if (!/^[0-9a-f-]{36}$/i.test(year) || !["0", "1", "2"].includes(rawPlaces))
    return { error: "กรุณาเลือกปีการศึกษาและจำนวนทศนิยม 0, 1 หรือ 2" };
  const client = await createClient();
  const args = {
    p_academic_year_id: year,
    p_rounding_enabled: enabled,
    p_decimal_places: places,
  };
  const fresh = await client.rpc("preview_grading_policy", args);
  if (fresh.error)
    return { error: "ดูตัวอย่างไม่ได้ กรุณาตรวจสอบสิทธิ์ผู้ดูแลและปีการศึกษา" };
  const preview = fresh.data as unknown as PolicyPreview;
  if (form.get("mode") !== "confirm") return { preview };
  if (form.get("fingerprint") !== preview.fingerprint)
    return {
      preview,
      error: "ข้อมูลเปลี่ยนจากตัวอย่าง กรุณาตรวจสอบและยืนยันใหม่",
    };
  if (preview.used_courses > 0 && form.get("acknowledge") !== "yes")
    return {
      preview,
      error: "กรุณายืนยันว่าได้ตรวจสอบผลกระทบต่อนโยบายที่ใช้งานแล้ว",
    };
  const saved = await client.rpc("save_grading_policy", {
    ...args,
    p_fingerprint: preview.fingerprint,
    p_acknowledge: form.get("acknowledge") === "yes",
  });
  if (saved.error)
    return {
      error:
        "ข้อมูลเปลี่ยนระหว่างบันทึก หรือไม่มีสิทธิ์ กรุณาดูตัวอย่างใหม่ก่อนยืนยัน",
    };
  revalidatePath("/admin/settings/grading-policy");
  revalidatePath("/classes", "layout");
  return { message: "บันทึกนโยบายแล้ว ผลที่ส่ง ยืนยัน หรือล็อกไว้ยังคงเดิม" };
}
