import "server-only";
import { loadOfferingDetail } from "./operations-data";
import { loadScoreEntryWorkspace } from "./score-data";
import type { TemplateManifest } from "./score-excel";

export async function loadScoreExchange(offeringId: string, schoolId: string) {
  const [detail, workspace] = await Promise.all([
    loadOfferingDetail(offeringId, schoolId),
    loadScoreEntryWorkspace(offeringId, schoolId),
  ]);
  if (!detail) throw new Error("ไม่พบรายวิชาหรือไม่มีสิทธิ์เข้าถึง");
  if (!workspace.editable || detail.offering.status !== "ACTIVE")
    throw new Error("สมุดคะแนนนี้ดูได้อย่างเดียว");
  const activeAssignments = new Set(workspace.assessments.map(a => a.id));
  const activeStudents = new Set(detail.roster.map(s => s.enrollmentId));
  const manifest: TemplateManifest = {
    format: 1,
    offeringId,
    students: detail.roster,
    assessments: workspace.assessments,
    scores: workspace.scores.filter(s => activeAssignments.has(s.assessmentId) && activeStudents.has(s.enrollmentId)),
  };
  return {
    manifest,
    title: `${detail.offering.subjectCode} ${detail.offering.subjectName} · ${detail.offering.sectionName}`,
  };
}
