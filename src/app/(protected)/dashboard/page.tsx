import Link from "next/link";

import { requireUserContext } from "@/lib/auth/context";

export default async function DashboardPage() {
  const context = await requireUserContext();

  return (
    <div className="page-stack">
      <section className="page-heading">
        <p className="eyebrow">ภาพรวมระบบ</p>
        <h1>สวัสดี {context.displayName}</h1>
        <p>โครงระบบพร้อมแล้ว เลือกพื้นที่ทำงานตามสิทธิ์ของคุณ</p>
      </section>

      <section className="module-grid" aria-label="พื้นที่ทำงาน">
        {context.roles.includes("ADMIN") ? (
          <Link className="module-card module-card-active" href="/admin">
            <span className="module-icon" aria-hidden="true">A</span>
            <div>
              <h2>พื้นที่ผู้ดูแล</h2>
              <p>ตรวจสอบโครงสร้างโรงเรียน บัญชี และการตั้งค่าระบบ</p>
            </div>
            <span className="card-arrow" aria-hidden="true">→</span>
          </Link>
        ) : null}

        {context.roles.includes("TEACHER") ? (
          <Link className="module-card module-card-active" href="/teacher">
            <span className="module-icon" aria-hidden="true">T</span>
            <div>
              <h2>พื้นที่ครู</h2>
              <p>เข้าถึงรายวิชาและสมุดคะแนนที่ได้รับมอบหมาย</p>
            </div>
            <span className="card-arrow" aria-hidden="true">→</span>
          </Link>
        ) : null}

        <article className="module-card module-card-muted">
          <span className="module-icon" aria-hidden="true">4</span>
          <div>
            <h2>โมดูลการจัดการข้อมูล</h2>
            <p>จะเริ่มพัฒนาใน Stage 4 หลังจากฐานแอปได้รับการตรวจรับ</p>
          </div>
          <span className="status-pill">เร็ว ๆ นี้</span>
        </article>
      </section>
    </div>
  );
}
