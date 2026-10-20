"use server";
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireUserContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { loadScoreExchange } from "@/lib/academic/score-exchange";
import {
  extractTemplateCells,
  readScoreWorkbook,
  previewScoreImport,
  type TemplateManifest,
  type ImportPreview,
} from "@/lib/academic/score-excel";
import type { Json } from "@/types/database";
export type ExcelState = {
  error?: string;
  message?: string;
  preview?: Omit<ImportPreview, "entries">;
  fingerprint?: string;
  done?: boolean;
};
export async function processExcel(
  _previous: ExcelState,
  form: FormData,
): Promise<ExcelState> {
  const context = await requireUserContext();
  const offeringId = String(form.get("offering_id") ?? "");
  const file = form.get("file");
  if (
    !(file instanceof File) ||
    !/\.xlsx$/i.test(file.name) ||
    file.size > 4_000_000
  )
    return { error: "เลือกไฟล์ .xlsx ขนาดไม่เกิน 4 MB" };
  try {
    const { manifest: current } = await loadScoreExchange(
      offeringId,
      context.school.id,
    );
    const {
      book,
      templateId,
      offeringId: fileOffering,
    } = await readScoreWorkbook(Buffer.from(await file.arrayBuffer()));
    if (fileOffering !== offeringId)
      throw new Error("ไฟล์นี้เป็นของรายวิชาอื่น");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("score_templates")
      .select("manifest")
      .eq("id", templateId)
      .eq("school_id", context.school.id)
      .eq("course_offering_id", offeringId)
      .single();
    if (error || !data)
      throw new Error("ไม่พบไฟล์ต้นแบบของรายวิชานี้ กรุณาดาวน์โหลดใหม่");
    const exported = data.manifest as unknown as TemplateManifest;
    const preview = previewScoreImport(
      extractTemplateCells(book, exported),
      exported,
      current,
    );
    const fingerprint = createHash("sha256")
      .update(JSON.stringify(preview))
      .digest("hex");
    const { entries, ...display } = preview;
    const state: ExcelState = { preview: display, fingerprint };
    if (form.get("mode") !== "confirm") return state;
    if (form.get("fingerprint") !== fingerprint)
      return {
        ...state,
        error: "ข้อมูลเปลี่ยนจากตอนแสดงตัวอย่าง กรุณาตรวจสอบและยืนยันอีกครั้ง",
      };
    if (preview.conflicts && form.get("overwrite") !== "yes")
      return { ...state, error: "กรุณายืนยันแทนที่คะแนนเดิมตามรายการ" };
    if (!entries.length)
      return { ...state, message: "ไม่มีคะแนนที่ต้องเปลี่ยนแปลง", done: true };
    const saved = await supabase.rpc("import_score_cells", {
      p_course_offering_id: offeringId,
      p_entries: entries as unknown as Json,
    });
    if (saved.error)
      return {
        error:
          "ข้อมูลหรือสถานะเปลี่ยนแปลงระหว่างบันทึก กรุณาแสดงตัวอย่างใหม่ก่อนยืนยัน",
      };
    revalidatePath(`/classes/${offeringId}/scores`);
  revalidatePath(`/classes/${offeringId}/results`);
    return {
      done: true,
      message: `นำเข้า ${saved.data} ช่องแล้ว · ข้าม ${preview.skipped} รายการ · ไม่เปลี่ยน ${preview.unchanged} ช่อง`,
    };
  } catch (e) {
    return {
      error:
        e instanceof Error && /[\u0e00-\u0e7f]/.test(e.message)
          ? e.message
          : "อ่านไฟล์ไม่สำเร็จ กรุณาใช้ไฟล์ .xlsx ต้นแบบของรายวิชานี้",
    };
  }
}
