import Link from "next/link";

import { requireRole } from "@/lib/auth/context";
import { setupModuleKeys, setupModules } from "@/lib/admin/setup-config";
import { loadSetupCounts } from "@/lib/admin/setup-data";

export default async function AdminPage() {
  const context = await requireRole("ADMIN");
  const counts = await loadSetupCounts(context.school.id);
  const completed = setupModuleKeys.filter((key) => counts[key] > 0).length;
  const progress = Math.round((completed / setupModuleKeys.length) * 100);

  return (
    <div className="page-stack">
      <section className="page-heading">
        <p className="eyebrow">ADMIN ACADEMIC SETUP</p>
        <h1>ตั้งค่าข้อมูลพื้นฐาน</h1>
        <p>เตรียมข้อมูลหลักของ {context.school.name_th} ก่อนจัดชั้นเรียนและเปิดสมุดคะแนน</p>
      </section>

      <section className="setup-progress" aria-label="ความพร้อมของข้อมูล">
        <div className="progress-copy">
          <span>ความพร้อม Stage 4A</span>
          <strong>{completed} จาก {setupModuleKeys.length} หมวดมีข้อมูล</strong>
          <p>ครบทุกหมวดแล้วจึงพร้อมไปยังการจัดชั้นเรียนใน Stage 4B</p>
        </div>
        <div className="progress-value"><strong>{progress}%</strong></div>
        <div className="progress-track" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
      </section>

      {completed === setupModuleKeys.length ? <Link className="module-card module-card-active" href="/admin/classes"><span className="module-icon" aria-hidden="true">4B</span><div><h2>ไปยังการจัดชั้นเรียน</h2><p>จัดนักเรียนเข้าห้อง เปิดรายวิชา มอบหมายครู และดูรายชื่อ</p></div><span className="card-arrow" aria-hidden="true">→</span></Link> : null}

      <Link className="module-card module-card-active" href="/admin/accounts"><span className="module-icon" aria-hidden="true">4C</span><div><h2>จัดการบัญชีผู้ใช้</h2><p>เชิญผู้ใช้ กำหนดบทบาท เชื่อมข้อมูลครู และปิดใช้งานบัญชีอย่างปลอดภัย</p></div><span className="card-arrow" aria-hidden="true">→</span></Link>

      <Link className="module-card module-card-active" href="/admin/settings/grading-policy"><span className="module-icon">5C</span><div><h2>นโยบายการให้เกรด</h2><p>ตรวจผลกระทบและกำหนดการปัดคะแนนตามปีการศึกษา</p></div></Link>

      <section className="setup-module-grid" aria-label="หมวดข้อมูลพื้นฐาน">
        {setupModuleKeys.map((key) => {
          const moduleConfig = setupModules[key];
          return (
            <Link className="setup-module-card" href={`/admin/setup/${key}`} key={key}>
              <span className="module-icon" aria-hidden="true">{moduleConfig.icon}</span>
              <div>
                <div className="setup-card-title"><h2>{moduleConfig.title}</h2><span>{counts[key]}</span></div>
                <p>{moduleConfig.description}</p>
              </div>
              <span className="card-arrow" aria-hidden="true">→</span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
