import Link from "next/link";

import { archiveCourseOffering, saveCourseOffering } from "../classes/actions";
import { requireRole } from "@/lib/auth/context";
import { loadOfferingWorkspace } from "@/lib/academic/operations-data";

type Props = { searchParams: Promise<{ success?: string; error?: string }> };

export default async function OfferingsPage({ searchParams }: Props) {
  const context = await requireRole("ADMIN");
  const params = await searchParams;
  const data = await loadOfferingWorkspace(context.school.id);
  return (
    <div className="page-stack setup-page">
      <nav className="breadcrumbs"><Link href="/admin/classes">จัดชั้นเรียน</Link><span>/</span><span>รายวิชาที่เปิดสอน</span></nav>
      <section className="page-heading heading-row"><div><p className="eyebrow">COURSE OFFERINGS</p><h1>รายวิชาที่เปิดสอน</h1><p>หนึ่งรายการผูกด้วยรหัสถาวรของภาคเรียน วิชา ห้อง และครูผู้สอนหลักหนึ่งคน</p></div><span className="record-count">{data.offerings.filter((x) => x.status === "ACTIVE").length} รายการ</span></section>
      {params.error ? <p className="form-message form-message-error">{params.error}</p> : null}
      {params.success ? <p className="form-message form-message-success">{params.success}</p> : null}
      <section className="setup-form-panel">
        <div className="panel-heading"><div><p className="eyebrow">เปิดรายวิชา</p><h2>เพิ่มรายการสอน</h2></div></div>
        <form action={saveCourseOffering} className="setup-form">
          <div className="form-grid">
            <label className="field">ภาคเรียน<select name="term_id" required><option value="">เลือกภาคเรียน</option>{data.terms.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
            <label className="field">ห้องเรียน<select name="section_id" required><option value="">เลือกห้อง</option>{data.sections.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select><small>ต้องเป็นปีเดียวกับภาคเรียน</small></label>
            <label className="field">รายวิชา<select name="subject_id" required><option value="">เลือกวิชา</option>{data.subjects.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
            <label className="field">ครูผู้สอนหลัก<select name="teacher_id" required><option value="">เลือกครู</option>{data.teachers.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
          </div>
          <div className="form-actions"><button className="button button-primary" type="submit">เปิดรายวิชา</button></div>
        </form>
      </section>
      <section className="records-panel">
        <div className="panel-heading records-heading"><div><p className="eyebrow">OFFERINGS</p><h2>รายการทั้งหมด</h2></div></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>วิชา</th><th>ภาคเรียน/ห้อง</th><th>ครูผู้สอน</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>
          {data.offerings.map((row) => <tr key={row.id}><td><Link className="text-link" href={`/classes/${row.id}`}>{row.subjectCode} · {row.subjectName}</Link></td><td>{row.academicYear} {row.termName}<br />{row.sectionName}</td><td>{row.teacherCode} · {row.teacherName}<br /><span className={`record-status ${row.teacherLinked ? "status-good" : "status-waiting"}`}>{row.teacherLinked ? "เชื่อมบัญชีแล้ว" : "ยังไม่เชื่อมบัญชี"}</span></td><td><span className={`record-status ${row.status === "ACTIVE" ? "status-good" : "status-muted"}`}>{row.status}</span></td><td>{row.status === "ACTIVE" ? <div className="table-actions"><details className="edit-details"><summary>แก้ไข</summary><form action={saveCourseOffering} className="popover-form"><input name="id" type="hidden" value={row.id} /><label>ภาคเรียน<select defaultValue={row.termId} name="term_id">{data.terms.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label><label>ห้อง<select defaultValue={row.sectionId} name="section_id">{data.sections.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label><label>วิชา<select defaultValue={row.subjectId} name="subject_id">{data.subjects.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label><label>ครู<select defaultValue={row.teacherId} name="teacher_id">{data.teachers.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label><button className="button button-primary" type="submit">บันทึก</button></form></details><form action={archiveCourseOffering}><input name="id" type="hidden" value={row.id} /><button className="table-action table-action-danger" type="submit">เก็บเข้าคลัง</button></form></div> : "—"}</td></tr>)}
        </tbody></table></div>
        {!data.offerings.length ? <div className="empty-state compact-empty"><p>ยังไม่มีรายวิชาที่เปิดสอน</p></div> : null}
      </section>
    </div>
  );
}
