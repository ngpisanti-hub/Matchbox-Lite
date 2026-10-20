import Link from "next/link";
import { notFound } from "next/navigation";
import { loadOfferingDetail } from "@/lib/academic/operations-data";
import { loadScoreEntryWorkspace } from "@/lib/academic/score-data";
import { loadAssessmentSetup } from "@/lib/academic/assessment-data";
import { requireUserContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { GradebookTools } from "./gradebook-tools";
export default async function ScoreEntryPage({
  params,
}: {
  params: Promise<{ offeringId: string }>;
}) {
  const context = await requireUserContext();
  const { offeringId } = await params;
  const [detail, workspace] = await Promise.all([
    loadOfferingDetail(offeringId, context.school.id),
    loadScoreEntryWorkspace(offeringId, context.school.id),
  ]);
  if (!detail) notFound();
  const editable = workspace.editable && detail.offering.status === "ACTIVE";
  let setup = await loadAssessmentSetup(offeringId, context.school.id);
  if (editable && !setup.categories.length) {
    const client = await createClient();
    const result = await client.rpc("ensure_classwork_category", {
      p_course_offering_id: offeringId,
    });
    if (result.error)
      throw new Error("เตรียมหมวดเริ่มต้นไม่สำเร็จ กรุณาลองอีกครั้ง");
    setup = await loadAssessmentSetup(offeringId, context.school.id);
  }
  return (
    <div className="page-stack score-page">
      <nav className="breadcrumbs">
        <Link
          href={
            context.roles.includes("ADMIN") ? "/admin/offerings" : "/teacher"
          }
        >
          รายวิชาของฉัน
        </Link>
        <span>/</span>
        <span>สมุดคะแนน</span>
      </nav>
      <section className="page-heading heading-row">
        <div>
          <h1>สมุดคะแนน · {detail.offering.sectionName}</h1>
          <p>
            {detail.offering.subjectCode} {detail.offering.subjectName} ·{" "}
            {detail.offering.academicYear} {detail.offering.termName}
          </p>
        </div>
        <span
          className={`record-status ${editable ? "status-good" : "status-muted"}`}
        >
          {editable ? "แก้ไขได้" : "ดูอย่างเดียว"}
        </span>
      </section>
      <Link className="button button-secondary" href={`/classes/${offeringId}/results`}>ตรวจผลการเรียน</Link>
      <GradebookTools
        offeringId={offeringId}
        categories={setup.categories}
        totalWeight={setup.totalWeight}
        assessments={workspace.assessments}
        scores={workspace.scores}
        students={detail.roster}
        editable={editable}
      />
    </div>
  );
}
