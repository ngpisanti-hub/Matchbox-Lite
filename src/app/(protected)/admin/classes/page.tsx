import Link from "next/link";

import { requireRole } from "@/lib/auth/context";
import { loadAcademicOperationsSummary } from "@/lib/academic/operations-data";

export default async function ClassesPage() {
  const context = await requireRole("ADMIN");
  const summary = await loadAcademicOperationsSummary(context.school.id);
  return (
    <div className="page-stack">
      <section className="page-heading">
        <p className="eyebrow">STAGE 4B · ACADEMIC OPERATIONS</p>
        <h1>จัดชั้นเรียน</h1>
        <p>จัดนักเรียนเข้าห้อง เปิดรายวิชา มอบหมายครู และสร้างรายชื่อจากข้อมูลปัจจุบันโดยอัตโนมัติ</p>
      </section>
      <section className="info-panel" aria-label="สรุปการจัดชั้นเรียน">
        <div><span>นักเรียนที่กำลังเรียน</span><strong>{summary.activeEnrollments} คน</strong></div>
        <div><span>รายวิชาที่เปิดสอน</span><strong>{summary.activeOfferings} รายการ</strong></div>
        <div><span>ประวัติการย้าย/ออก</span><strong>{summary.historyRecords} รายการ</strong></div>
      </section>
      <section className="module-grid">
        <Link className="module-card module-card-active" href="/admin/enrollments">
          <span className="module-icon">01</span><div><h2>นักเรียนและห้องเรียน</h2><p>เพิ่มนักเรียนเข้าห้อง ย้ายห้อง และปิดสถานะโดยเก็บประวัติ</p></div><span className="card-arrow">→</span>
        </Link>
        <Link className="module-card module-card-active" href="/admin/offerings">
          <span className="module-icon">02</span><div><h2>รายวิชาที่เปิดสอน</h2><p>เลือกภาคเรียน วิชา ห้อง และครูประจำรายวิชา</p></div><span className="card-arrow">→</span>
        </Link>
      </section>
    </div>
  );
}
