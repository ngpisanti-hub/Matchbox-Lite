import Link from "next/link";
import { notFound } from "next/navigation";

import { loadAssessmentSetup } from "@/lib/academic/assessment-data";
import { loadOfferingDetail } from "@/lib/academic/operations-data";
import { requireUserContext } from "@/lib/auth/context";

import { moveAssessment, saveAssessment, saveCategory, toggleCategory, transitionAssessment } from "./actions";

type Props = {
  params: Promise<{ offeringId: string }>;
  searchParams: Promise<{ success?: string; error?: string }>;
};

const statusLabel = { DRAFT: "ร่าง", ACTIVE: "ใช้งาน", ARCHIVED: "เก็บถาวร" } as const;

export default async function AssessmentSetupPage({ params, searchParams }: Props) {
  const context = await requireUserContext();
  const [{ offeringId }, query] = await Promise.all([params, searchParams]);
  const [detail, setup] = await Promise.all([
    loadOfferingDetail(offeringId, context.school.id),
    loadAssessmentSetup(offeringId, context.school.id),
  ]);
  if (!detail) notFound();
  const activeCategories = setup.categories.filter((item) => item.isActive);

  return (
    <div className="page-stack setup-page">
      <nav className="breadcrumbs">
        <Link href={`/classes/${offeringId}`}>{detail.offering.subjectCode} · {detail.offering.sectionName}</Link>
        <span>/</span><span>ตั้งค่าการวัดผล</span>
      </nav>

      <section className="page-heading heading-row">
        <div><p className="eyebrow">STAGE 5A · ASSESSMENT SETUP</p><h1>ตั้งค่าการวัดผล</h1><p>กำหนดหมวดน้ำหนักและงานวัดผลของ {detail.offering.subjectName} ในหน้าเดียว</p></div>
        <span className={`record-status ${setup.ready ? "status-good" : "status-waiting"}`}>{setup.ready ? "น้ำหนักครบ 100%" : "กรอกคะแนนได้ · ปรับน้ำหนักก่อนยืนยันผล"}</span>
      </section>

      {query.error ? <p className="form-message form-message-error" role="alert">{query.error}</p> : null}
      {query.success ? <p className="form-message form-message-success" role="status">{query.success}</p> : null}
      {!setup.editable ? <p className="form-message form-message-error">สมุดคะแนนอยู่ในสถานะ {setup.gradebookStatus} จึงดูได้อย่างเดียว</p> : null}

      <section className="info-panel" aria-label="ความพร้อมการวัดผล">
        <div><span>น้ำหนักหมวดที่ใช้งาน</span><strong className={setup.totalWeight === 100 ? "text-success" : "text-danger"}>{setup.totalWeight}% / 100%</strong></div>
        <div><span>งานวัดผลที่เปิดใช้</span><strong>{setup.activeAssessments} รายการ</strong></div>
        <div><span>สถานะสมุดคะแนน</span><strong>{setup.gradebookStatus}</strong></div>
      </section>

      <section className="setup-form-panel">
        <div className="panel-heading"><div><p className="eyebrow">1 · SCORE CATEGORIES</p><h2>หมวดคะแนนและน้ำหนัก</h2></div><span className="record-count">ครบ 100% ก่อนยืนยันผล</span></div>
        {setup.editable ? <form action={saveCategory} className="setup-form">
          <input name="course_offering_id" type="hidden" value={offeringId} />
          <input name="sort_order" type="hidden" value={setup.categories.length + 1} />
          <div className="form-grid"><label className="field">ชื่อหมวด<input name="name" placeholder="เช่น ระหว่างเรียน" required /></label><label className="field">น้ำหนัก (%)<input max="100" min="0.01" name="weight_percent" required step="0.01" type="number" /></label></div>
          <div className="form-actions"><button className="button button-primary" type="submit">เพิ่มหมวดคะแนน</button></div>
        </form> : null}
        <div className="table-wrap assessment-table"><table className="data-table"><thead><tr><th>หมวด</th><th>น้ำหนัก</th><th>งานวัดผล</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>{setup.categories.map((category) => <tr key={category.id}><td>{category.name}</td><td><strong>{category.weightPercent}%</strong></td><td>{category.assessmentCount}</td><td><span className={`record-status ${category.isActive ? "status-good" : "status-muted"}`}>{category.isActive ? "ใช้งาน" : "เก็บแล้ว"}</span></td><td>{setup.editable ? <div className="table-actions"><details className="edit-details"><summary>แก้ไข</summary><form action={saveCategory} className="popover-form"><input name="course_offering_id" type="hidden" value={offeringId} /><input name="id" type="hidden" value={category.id} /><input name="sort_order" type="hidden" value={category.sortOrder} /><input name="is_active" type="hidden" value={String(category.isActive)} /><label>ชื่อหมวด<input defaultValue={category.name} name="name" required /></label><label>น้ำหนัก (%)<input defaultValue={category.weightPercent} max="100" min="0.01" name="weight_percent" required step="0.01" type="number" /></label><button className="button button-primary" type="submit">บันทึก</button></form></details><form action={toggleCategory}><input name="course_offering_id" type="hidden" value={offeringId} /><input name="id" type="hidden" value={category.id} /><input name="activate" type="hidden" value={String(!category.isActive)} /><button className={`table-action ${category.isActive ? "table-action-danger" : ""}`} type="submit">{category.isActive ? "เก็บ" : "เปิดใช้"}</button></form></div> : "—"}</td></tr>)}</tbody></table></div>
        {!setup.categories.length ? <div className="empty-state compact-empty"><p>เริ่มจากเพิ่มหมวดคะแนน เช่น ระหว่างเรียน 70% และปลายภาค 30%</p></div> : null}
      </section>

      <section className="setup-form-panel">
        <div className="panel-heading"><div><p className="eyebrow">2 · ASSESSMENTS</p><h2>งานวัดผล</h2></div><span className="record-count">สร้างเป็นฉบับร่างก่อน</span></div>
        {setup.editable && activeCategories.length ? <form action={saveAssessment} className="setup-form">
          <input name="course_offering_id" type="hidden" value={offeringId} /><input name="sort_order" type="hidden" value={setup.assessments.length + 1} />
          <div className="form-grid"><label className="field">ชื่องานวัดผล<input name="title" placeholder="เช่น แบบทดสอบหน่วยที่ 1" required /></label><label className="field">หมวดคะแนน<select name="category_id" required>{activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name} · {category.weightPercent}%</option>)}</select></label><label className="field">คะแนนเต็ม<input min="0.01" name="max_score" required step="0.01" type="number" /></label><label className="field">วันที่วัดผล<input name="assessment_date" type="date" /></label></div>
          <div className="form-actions"><button className="button button-primary" type="submit">เพิ่มฉบับร่าง</button></div>
        </form> : setup.editable ? <p className="form-message form-message-error">เพิ่มหมวดคะแนนที่ใช้งานอย่างน้อยหนึ่งหมวดก่อน</p> : null}
      </section>

      <section className="records-panel">
        <div className="panel-heading records-heading"><div><p className="eyebrow">ASSESSMENT PLAN</p><h2>รายการงานวัดผล</h2></div><span className="record-count">{setup.assessments.length} รายการ</span></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>ลำดับ</th><th>งานวัดผล</th><th>หมวด</th><th>คะแนนเต็ม</th><th>วันที่</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>{setup.assessments.map((assessment, index) => <tr key={assessment.id}><td>{index + 1}</td><td><strong>{assessment.title}</strong></td><td>{assessment.categoryName}</td><td>{assessment.maxScore}</td><td>{assessment.assessmentDate}</td><td><span className={`record-status ${assessment.status === "ACTIVE" ? "status-good" : assessment.status === "DRAFT" ? "status-waiting" : "status-muted"}`}>{statusLabel[assessment.status]}</span></td><td>{setup.editable && assessment.status !== "ARCHIVED" ? <div className="table-actions"><form action={moveAssessment}><input name="course_offering_id" type="hidden" value={offeringId} /><input name="id" type="hidden" value={assessment.id} /><input name="direction" type="hidden" value="up" /><button className="table-action" disabled={index === 0} title="เลื่อนขึ้น" type="submit">↑</button></form><form action={moveAssessment}><input name="course_offering_id" type="hidden" value={offeringId} /><input name="id" type="hidden" value={assessment.id} /><input name="direction" type="hidden" value="down" /><button className="table-action" disabled={index === setup.assessments.length - 1} title="เลื่อนลง" type="submit">↓</button></form><details className="edit-details"><summary>แก้ไข</summary><form action={saveAssessment} className="popover-form"><input name="course_offering_id" type="hidden" value={offeringId} /><input name="id" type="hidden" value={assessment.id} /><input name="sort_order" type="hidden" value={assessment.sortOrder} /><label>ชื่อ<input defaultValue={assessment.title} name="title" required /></label><label>หมวด<select defaultValue={assessment.categoryId} name="category_id">{activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>คะแนนเต็ม<input defaultValue={assessment.maxScore} min="0.01" name="max_score" required step="0.01" type="number" /></label><label>วันที่<input defaultValue={assessment.assessmentDate ?? ""} name="assessment_date" type="date" /></label><button className="button button-primary" type="submit">บันทึก</button></form></details><form action={transitionAssessment}><input name="course_offering_id" type="hidden" value={offeringId} /><input name="id" type="hidden" value={assessment.id} /><input name="target_status" type="hidden" value={assessment.status === "DRAFT" ? "ACTIVE" : "ARCHIVED"} /><button className={`table-action ${assessment.status === "ACTIVE" ? "table-action-danger" : ""}`} type="submit">{assessment.status === "DRAFT" ? "เปิดใช้" : "เก็บถาวร"}</button></form></div> : "—"}</td></tr>)}</tbody></table></div>
        {!setup.assessments.length ? <div className="empty-state compact-empty"><p>ยังไม่มีงานวัดผล</p></div> : null}
      </section>
    </div>
  );
}
