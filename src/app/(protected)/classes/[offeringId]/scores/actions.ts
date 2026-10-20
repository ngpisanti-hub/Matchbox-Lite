"use server";

import { revalidatePath } from "next/cache";

import { requireUserContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

const statuses = new Set(["SCORED", "MISSING", "ABSENT", "EXEMPT", "INCOMPLETE", "NOT_GRADED"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type SaveScoreState = {
  status: "idle" | "success" | "error";
  message: string;
  savedAt?: string;
};

type ScoreEntry = {
  enrollment_id: string;
  assessment_id: string;
  score_status: string;
  score: number | null;
};

function errorMessage(raw: string) {
  if (raw.includes("read-only") || raw.includes("not assigned")) return "สมุดคะแนนนี้ดูได้อย่างเดียว หรือบัญชีนี้ไม่ได้รับมอบหมาย";
  if (raw.includes("active in this class roster")) return "รายชื่อนักเรียนเปลี่ยนแปลงแล้ว กรุณาโหลดหน้าใหม่";
  if (raw.includes("exceeds its maximum") || raw.includes("exceed assessment maximum")) return "มีคะแนนเกินคะแนนเต็ม กรุณาตรวจสอบช่องที่แจ้งเตือน";
  if (raw.includes("unavailable")) return "รายการวัดผลเปลี่ยนแปลงแล้ว กรุณาโหลดหน้าใหม่";
  return "บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง";
}

function parseEntries(raw: FormDataEntryValue | null): ScoreEntry[] {
  if (typeof raw !== "string" || raw.length > 1_000_000) throw new Error("ข้อมูลคะแนนมีขนาดไม่ถูกต้อง");
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.length > 10000) throw new Error("จำนวนช่องคะแนนไม่ถูกต้อง");

  return parsed.map((value) => {
    if (!value || typeof value !== "object") throw new Error("รูปแบบคะแนนไม่ถูกต้อง");
    const entry = value as Partial<ScoreEntry>;
    if (!uuidPattern.test(entry.enrollment_id ?? "") || !uuidPattern.test(entry.assessment_id ?? "")) {
      throw new Error("รหัสอ้างอิงคะแนนไม่ถูกต้อง");
    }
    if (!statuses.has(entry.score_status ?? "")) throw new Error("สถานะคะแนนไม่ถูกต้อง");
    const score = entry.score;
    if (entry.score_status === "SCORED") {
      if (typeof score !== "number" || !Number.isFinite(score) || score < 0) throw new Error("คะแนนต้องเป็นเลขศูนย์หรือมากกว่า");
    } else if (score !== null) {
      throw new Error("สถานะพิเศษต้องไม่มีคะแนนตัวเลข");
    }
    return entry as ScoreEntry;
  });
}

export async function saveScoreGrid(_previous: SaveScoreState, formData: FormData): Promise<SaveScoreState> {
  await requireUserContext();
  const offeringId = String(formData.get("course_offering_id") ?? "");
  if (!uuidPattern.test(offeringId)) return { status: "error", message: "ไม่พบรายวิชาที่ต้องการบันทึก" };

  let entries: ScoreEntry[];
  try {
    entries = parseEntries(formData.get("entries"));
  } catch (error) {
    return { status: "error", message: error instanceof Error ? error.message : "ข้อมูลคะแนนไม่ถูกต้อง" };
  }
  if (!entries.length) return { status: "error", message: "ยังไม่มีคะแนนที่เปลี่ยนแปลง" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_score_grid", {
    p_course_offering_id: offeringId,
    p_entries: entries as unknown as Json,
  });
  if (error) return { status: "error", message: errorMessage(error.message) };

  revalidatePath(`/classes/${offeringId}/scores`);
  revalidatePath(`/classes/${offeringId}/results`);
  revalidatePath(`/classes/${offeringId}`);
  return {
    status: "success",
    message: `บันทึก ${entries.length} ช่องแล้ว`,
    savedAt: new Date().toISOString(),
  };
}
