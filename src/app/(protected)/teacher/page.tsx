import { requireRole } from "@/lib/auth/context";

export default async function TeacherPage() {
  await requireRole("TEACHER");

  return (
    <div className="page-stack">
      <section className="page-heading">
        <p className="eyebrow">สิทธิ์ครูผู้สอน</p>
        <h1>พื้นที่ครู</h1>
        <p>ระบบจะแสดงเฉพาะรายวิชาและนักเรียนที่ได้รับมอบหมาย</p>
      </section>
      <section className="empty-state">
        <span aria-hidden="true">▤</span>
        <h2>ยังไม่มีรายวิชาในหน้าจอนี้</h2>
        <p>หน้ารายวิชาและสมุดคะแนนจะพัฒนาใน Stage 4</p>
      </section>
    </div>
  );
}
