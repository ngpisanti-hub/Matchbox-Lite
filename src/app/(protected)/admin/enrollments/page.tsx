import Link from "next/link";

import { closeEnrollment, createEnrollment, transferEnrollment } from "../classes/actions";
import { requireRole } from "@/lib/auth/context";
import { loadEnrollmentWorkspace } from "@/lib/academic/operations-data";

type Props = { searchParams: Promise<{ success?: string; error?: string }> };

export default async function EnrollmentsPage({ searchParams }: Props) {
  const context = await requireRole("ADMIN");
  const params = await searchParams;
  const data = await loadEnrollmentWorkspace(context.school.id);
  const active = data.enrollments.filter((item) => item.status === "ACTIVE");
  return (
    <div className="page-stack setup-page">
      <nav className="breadcrumbs"><Link href="/admin/classes">จัดชั้นเรียน</Link><span>/</span><span>นักเรียนและห้องเรียน</span></nav>
      <section className="page-heading heading-row"><div><p className="eyebrow">ANNUAL ENROLLMENT</p><h1>นักเรียนและห้องเรียน</h1><p>หนึ่งคนมีห้องปัจจุบันได้หนึ่งห้องต่อปีการศึกษา การย้ายจะเก็บประวัติเดิม</p></div><span className="record-count">{active.length} คนกำลังเรียน</span></section>
      {params.error ? <p className="form-message form-message-error">{params.error}</p> : null}
      {params.success ? <p className="form-message form-message-success">{params.success}</p> : null}
      <section className="setup-form-panel">
        <div className="panel-heading"><div><p className="eyebrow">เพิ่มรายการ</p><h2>จัดนักเรียนเข้าห้อง</h2></div></div>
        <form action={createEnrollment} className="setup-form">
          <div className="form-grid">
            <label className="field">นักเรียน<select name="student_id" required><option value="">เลือกนักเรียน</option>{data.students.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
            <label className="field">ปีการศึกษา<select name="academic_year_id" required><option value="">เลือกปี</option>{data.years.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
            <label className="field">ห้องเรียน<select name="section_id" required><option value="">เลือกห้อง</option>{data.sections.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select><small>ระบบตรวจว่าห้องอยู่ในปีที่เลือก</small></label>
            <label className="field">เลขที่<input min="1" name="enrollment_number" type="number" /></label>
            <label className="field">วันที่เริ่มเรียน<input defaultValue="2026-05-18" name="enrolled_on" required type="date" /></label>
          </div>
          <div className="form-actions"><button className="button button-primary" type="submit">เพิ่มเข้าห้อง</button></div>
        </form>
      </section>
      <section className="records-panel">
        <div className="panel-heading records-heading"><div><p className="eyebrow">CURRENT PLACEMENT</p><h2>ห้องเรียนปัจจุบัน</h2></div></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>นักเรียน</th><th>ปี/ห้อง</th><th>เลขที่</th><th>ย้ายห้อง</th><th>ปิดสถานะ</th></tr></thead><tbody>
          {active.map((row) => <tr key={row.id}><td><strong>{row.studentCode}</strong><br />{row.studentName}</td><td>{row.academicYear} · {row.sectionName}</td><td>{row.enrollmentNumber ?? "—"}</td><td>
            <form action={transferEnrollment} className="inline-form"><input name="enrollment_id" type="hidden" value={row.id} /><select aria-label="ห้องใหม่" name="section_id" required><option value="">เลือกห้องใหม่</option>{data.sections.filter((x) => x.academicYearId === row.academicYearId && x.value !== row.sectionId).map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select><input aria-label="เลขที่ใหม่" min="1" name="enrollment_number" placeholder="เลขที่" type="number" /><input aria-label="วันที่ย้าย" name="effective_date" required type="date" /><button className="table-action" type="submit">ย้าย</button></form>
          </td><td><form action={closeEnrollment} className="inline-form"><input name="enrollment_id" type="hidden" value={row.id} /><select aria-label="สถานะ" name="target_status"><option value="WITHDRAWN">ลาออก</option><option value="GRADUATED">จบการศึกษา</option></select><input aria-label="วันที่มีผล" name="effective_date" required type="date" /><button className="table-action table-action-danger" type="submit">ยืนยัน</button></form></td></tr>)}
        </tbody></table></div>
        {!active.length ? <div className="empty-state compact-empty"><p>ยังไม่มีนักเรียนในห้องเรียน</p></div> : null}
      </section>
      <section className="records-panel">
        <div className="panel-heading records-heading"><div><p className="eyebrow">IMMUTABLE HISTORY</p><h2>ประวัติการเปลี่ยนแปลง</h2></div></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>นักเรียน</th><th>ปี/ห้องเดิม</th><th>ช่วงวันที่</th><th>เหตุผล</th></tr></thead><tbody>{data.history.map((row) => <tr key={row.id}><td>{row.studentCode} · {row.studentName}</td><td>{row.academicYear} · {row.sectionName}</td><td>{row.effectiveFrom} – {row.effectiveTo}</td><td>{row.changeType}</td></tr>)}</tbody></table></div>
      </section>
    </div>
  );
}
