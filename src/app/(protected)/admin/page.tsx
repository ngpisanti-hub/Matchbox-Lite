import { requireRole } from "@/lib/auth/context";

export default async function AdminPage() {
  const context = await requireRole("ADMIN");

  return (
    <div className="page-stack">
      <section className="page-heading">
        <p className="eyebrow">สิทธิ์ผู้ดูแลระบบ</p>
        <h1>พื้นที่ผู้ดูแล</h1>
        <p>สิทธิ์ของคุณได้รับการยืนยันสำหรับ {context.school.name_th}</p>
      </section>

      <section className="info-panel">
        <div>
          <span>สถานะบัญชี</span>
          <strong>พร้อมใช้งาน</strong>
        </div>
        <div>
          <span>ขอบเขตข้อมูล</span>
          <strong>{context.school.code}</strong>
        </div>
        <div>
          <span>บทบาท</span>
          <strong>ADMIN</strong>
        </div>
      </section>

      <section className="empty-state">
        <span aria-hidden="true">◫</span>
        <h2>ฐานแอปพร้อมสำหรับโมดูลแรก</h2>
        <p>การจัดการข้อมูลโรงเรียนจะเริ่มตามแผน Stage 4</p>
      </section>
    </div>
  );
}
