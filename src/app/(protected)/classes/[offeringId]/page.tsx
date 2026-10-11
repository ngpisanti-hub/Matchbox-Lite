import Link from "next/link";
import { notFound } from "next/navigation";

import { requireUserContext } from "@/lib/auth/context";
import { loadOfferingDetail } from "@/lib/academic/operations-data";

type Props = { params: Promise<{ offeringId: string }> };

export default async function ClassDetailPage({ params }: Props) {
  const context = await requireUserContext();
  const { offeringId } = await params;
  const detail = await loadOfferingDetail(offeringId, context.school.id);
  if (!detail) notFound();
  const { offering, roster } = detail;
  const back = context.roles.includes("ADMIN") ? "/admin/offerings" : "/teacher";
  return (
    <div className="page-stack">
      <nav className="breadcrumbs"><Link href={back}>รายวิชาของฉัน</Link><span>/</span><span>{offering.subjectCode}</span></nav>
      <section className="page-heading heading-row"><div><p className="eyebrow">CLASS DETAIL · GENERATED ROSTER</p><h1>{offering.subjectName}</h1><p>{offering.subjectCode} · {offering.academicYear} {offering.termName} · {offering.sectionName}</p></div><div className="heading-actions"><span className="record-count">{roster.length} คน</span><Link className="button button-secondary" href={`/classes/${offeringId}/assessments`}>ตั้งค่าการวัดผล</Link><Link className="button button-primary" href={`/classes/${offeringId}/scores`}>กรอกคะแนน</Link></div></section>
      <section className="info-panel"><div><span>ระดับ/ห้อง</span><strong>{offering.gradeLevel} · {offering.sectionName}</strong></div><div><span>ครูผู้สอนหลัก</span><strong>{offering.teacherName}</strong></div><div><span>สถานะ</span><strong>{offering.status}</strong></div></section>
      <section className="records-panel">
        <div className="panel-heading records-heading"><div><p className="eyebrow">LIVE ROSTER</p><h2>รายชื่อนักเรียน</h2></div><span className="record-count">สร้างจากห้องปัจจุบัน</span></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>เลขที่</th><th>รหัสนักเรียน</th><th>ชื่อ–นามสกุล</th></tr></thead><tbody>{roster.map((student) => <tr key={student.enrollmentId}><td>{student.enrollmentNumber ?? "—"}</td><td>{student.studentCode}</td><td>{student.studentName}</td></tr>)}</tbody></table></div>
        {!roster.length ? <div className="empty-state compact-empty"><p>ยังไม่มีนักเรียนที่กำลังเรียนในห้องนี้</p></div> : null}
      </section>
    </div>
  );
}
