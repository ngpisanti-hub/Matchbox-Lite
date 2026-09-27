import Link from "next/link";

import { requireRole } from "@/lib/auth/context";
import { loadTeacherOfferings } from "@/lib/academic/operations-data";

export default async function TeacherPage() {
  const context = await requireRole("TEACHER");
  const offerings = await loadTeacherOfferings(context.school.id);

  return (
    <div className="page-stack">
      <section className="page-heading">
        <p className="eyebrow">สิทธิ์ครูผู้สอน</p>
        <h1>พื้นที่ครู</h1>
        <p>ระบบจะแสดงเฉพาะรายวิชาและนักเรียนที่ได้รับมอบหมาย</p>
      </section>
      {offerings.length ? <section className="module-grid">{offerings.map((offering) => <Link className="module-card module-card-active" href={`/classes/${offering.id}`} key={offering.id}><span className="module-icon">{offering.sectionCode}</span><div><h2>{offering.subjectCode} · {offering.subjectName}</h2><p>{offering.academicYear} {offering.termName} · {offering.sectionName}</p></div><span className="card-arrow">→</span></Link>)}</section> : <section className="empty-state">
        <span aria-hidden="true">▤</span><h2>ยังไม่มีรายวิชาที่เชื่อมกับบัญชีนี้</h2><p>ผู้ดูแลระบบต้องมอบหมายรายวิชาให้ระเบียนครูที่เชื่อมกับบัญชีของคุณ</p>
      </section>}
    </div>
  );
}
