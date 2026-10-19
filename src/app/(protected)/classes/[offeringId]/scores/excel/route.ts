import { requireUserContext } from "@/lib/auth/context";
import { loadScoreExchange } from "@/lib/academic/score-exchange";
import { buildScoreWorkbook } from "@/lib/academic/score-excel";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ offeringId: string }> },
) {
  const context = await requireUserContext();
  const { offeringId } = await params;
  try {
    const { manifest, title } = await loadScoreExchange(
      offeringId,
      context.school.id,
    );
    if (!manifest.assessments.length)
      return Response.json(
        { error: "เพิ่มงานก่อนดาวน์โหลดไฟล์" },
        { status: 400 },
      );
    if (
      manifest.students.length * manifest.assessments.length > 10000 ||
      manifest.assessments.length > 200 ||
      manifest.students.length > 1000
    )
      return Response.json(
        { error: "ไฟล์ต้องไม่เกิน 10,000 ช่อง, 200 งาน และ 1,000 คน" },
        { status: 400 },
      );
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("score_templates")
      .insert({
        school_id: context.school.id,
        course_offering_id: offeringId,
        manifest: manifest as unknown as Json,
      })
      .select("id")
      .single();
    if (error) throw error;
    const bytes = await buildScoreWorkbook(data.id, manifest, title);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="Matchbox-${offeringId.slice(0, 8)}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "ดาวน์โหลดไม่ได้ กรุณาตรวจสอบสิทธิ์และสถานะสมุดคะแนน" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
}
