import Link from "next/link";
import { notFound } from "next/navigation";

import { loadOfferingDetail } from "@/lib/academic/operations-data";
import { loadScoreEntryWorkspace } from "@/lib/academic/score-data";
import { requireUserContext } from "@/lib/auth/context";

import { ScoreGrid } from "./score-grid";

type Props = { params: Promise<{ offeringId: string }> };

export default async function ScoreEntryPage({ params }: Props) {
  const context = await requireUserContext();
  const { offeringId } = await params;
  const [detail, workspace] = await Promise.all([
    loadOfferingDetail(offeringId, context.school.id),
    loadScoreEntryWorkspace(offeringId, context.school.id),
  ]);
  if (!detail) notFound();
  const editable = workspace.editable && detail.offering.status === "ACTIVE";

  return (
    <div className="page-stack score-page">
      <nav className="breadcrumbs"><Link href={`/classes/${offeringId}`}>{detail.offering.subjectCode} · {detail.offering.sectionName}</Link><span>/</span><span>กรอกคะแนน</span></nav>
      <section className="page-heading heading-row">
        <div><p className="eyebrow">STAGE 5B · SCORE ENTRY</p><h1>กรอกคะแนน</h1><p>{detail.offering.subjectName} · {detail.offering.academicYear} {detail.offering.termName} · {detail.offering.sectionName}</p></div>
        <div className="heading-actions"><span className={`record-status ${editable ? "status-good" : "status-muted"}`}>{editable ? "แก้ไขได้" : "ดูอย่างเดียว"}</span><Link className="button button-secondary" href={`/classes/${offeringId}/assessments`}>ตั้งค่าการวัดผล</Link></div>
      </section>
      {!workspace.assessments.length ? <section className="empty-state"><span>＋</span><h2>ยังไม่มีงานวัดผลที่เปิดใช้</h2><p>ตั้งค่าหมวดคะแนนให้รวม 100% แล้วเปิดใช้งานงานวัดผลก่อนเริ่มกรอกคะแนน</p><Link className="button button-primary" href={`/classes/${offeringId}/assessments`}>ไปตั้งค่าการวัดผล</Link></section> : <ScoreGrid assessments={workspace.assessments} editable={editable} offeringId={offeringId} scores={workspace.scores} students={detail.roster} />}
    </div>
  );
}
