"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { AssessmentCategoryRecord } from "@/lib/academic/assessment-data";
import type { SavedScore, ScoreAssessment } from "@/lib/academic/score-data";
import type { RosterStudent } from "@/lib/academic/operations-data";
import { ScoreGrid } from "./score-grid";
import { changeSetup, type SetupState } from "./setup-actions";
import { processExcel, type ExcelState } from "./excel-actions";

function SetupForm({
  offeringId,
  category,
  categories,
  blocked,
}: {
  offeringId: string;
  category?: AssessmentCategoryRecord;
  categories?: AssessmentCategoryRecord[];
  blocked: boolean;
}) {
  const [state, action, pending] = useActionState(
    changeSetup,
    {} as SetupState,
  );
  const form = useRef<HTMLFormElement>(null);
  const lastSaved = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (state.savedAt && lastSaved.current !== state.savedAt) {
      lastSaved.current = state.savedAt;
      if (!category) form.current?.reset();
    }
  }, [state.savedAt, category]);
  const assignment = !!categories;
  return (
    <form action={action} ref={form} className="quick-add-form">
      <input type="hidden" name="offering_id" value={offeringId} />
      <input
        type="hidden"
        name="mode"
        value={assignment ? "assignment" : "category"}
      />
      <input type="hidden" name="id" value={category?.id ?? ""} />
      <fieldset disabled={blocked || pending} className="quick-add-fields">
        <label>
          {assignment ? "ชื่องาน" : "ชื่อหมวด"}
          <input
            name="name"
            required
            maxLength={200}
            defaultValue={category?.name}
            placeholder={assignment ? "เช่น ใบงานที่ 1" : "เช่น สอบปลายภาค"}
          />
        </label>
        <label>
          {assignment ? "คะแนนเต็ม" : "น้ำหนัก %"}
          <input
            name="amount"
            type="number"
            min="0.01"
            max={assignment ? undefined : 100}
            step="0.01"
            required
            defaultValue={category?.weightPercent}
          />
        </label>
        {assignment ? (
          <label>
            หมวด
            <select name="category_id" required>
              {categories
                .filter((c) => c.isActive)
                .map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
        ) : null}
        <button type="submit" className="button button-primary">
          {pending
            ? "กำลังบันทึก…"
            : assignment
              ? "เพิ่มงาน"
              : category
                ? "บันทึก"
                : "เพิ่มหมวด"}
        </button>
      </fieldset>
      {state.error ? (
        <p role="alert" className="form-message form-message-error">
          {state.error}
        </p>
      ) : state.message ? (
        <p role="status" className="form-message">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
function ExcelPanel({
  offeringId,
  blocked,
}: {
  offeringId: string;
  blocked: boolean;
}) {
  const [state, action, pending] = useActionState(
    processExcel,
    {} as ExcelState,
  );
  const [file, setFile] = useState<File | null>(null);
  const [approvedFingerprint, setApprovedFingerprint] = useState<string | null>(
    null,
  );
  const overwrite =
    !!state.fingerprint && approvedFingerprint === state.fingerprint;
  const router = useRouter();
  const done = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (state.done && done.current !== state.message) {
      done.current = state.message;
      router.refresh();
    }
  }, [state, router]);
  const preview = state.preview;
  return (
    <section className="excel-panel">
      <h2>Excel</h2>
      <p>
        ดาวน์โหลดไฟล์รายวิชานี้ กรอกเฉพาะช่องคะแนน แล้วนำกลับเข้ามา ·
        ช่องว่างคงคะแนนเดิม · M / A / E / I
      </p>
      {!blocked ? (
        <a
          className="button button-secondary"
          href={`/classes/${offeringId}/scores/excel`}
        >
          ดาวน์โหลดต้นแบบ .xlsx
        </a>
      ) : null}
      <form
        action={(data) => {
          if (file) data.set("file", file);
          action(data);
        }}
      >
        <input type="hidden" name="offering_id" value={offeringId} />
        <input
          type="hidden"
          name="fingerprint"
          value={state.fingerprint ?? ""}
        />
        <fieldset disabled={blocked || pending}>
          <label className="field">
            เลือกไฟล์ .xlsx (ไม่เกิน 4 MB)
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setApprovedFingerprint(null);
              }}
            />
          </label>
          {file ? <p>ไฟล์ที่เลือก: {file.name}</p> : null}
          <button
            className="button button-secondary"
            name="mode"
            value="preview"
            disabled={!file}
          >
            แสดงตัวอย่าง
          </button>
          {preview && !state.done ? (
            <div className="import-preview" aria-live="polite">
              <p>
                <strong>เปลี่ยน {preview.changes.length} ช่อง</strong> · แทนที่{" "}
                {preview.conflicts} · ค่าเดิม {preview.unchanged} · ช่องว่าง{" "}
                {preview.blanks} · ข้าม/ผิดพลาด {preview.skipped}
              </p>
              <details>
                <summary>
                  ดูรายการเปลี่ยนแปลง ({preview.changes.length})
                </summary>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>นักเรียน</th>
                        <th>งาน</th>
                        <th>เดิม</th>
                        <th>ใหม่</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.changes.map((c, i) => (
                        <tr key={i}>
                          <td>{c.student}</td>
                          <td>{c.assignment}</td>
                          <td>{c.before}</td>
                          <td>
                            {c.after}
                            {c.conflict ? " · แทนที่" : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
              {preview.issues.length ? (
                <details>
                  <summary>ดูรายการที่ข้าม ({preview.issues.length})</summary>
                  <ul>
                    {preview.issues.map((issue, i) => (
                      <li key={i}>{issue}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
              {preview.conflicts ? (
                <label className="conflict-confirm">
                  <input
                    type="checkbox"
                    name="overwrite"
                    value="yes"
                    checked={overwrite}
                    onChange={(e) =>
                      setApprovedFingerprint(
                        e.target.checked ? (state.fingerprint ?? null) : null,
                      )
                    }
                  />
                  ยืนยันแทนที่คะแนนเดิมทั้ง {preview.conflicts} ช่องตามรายการนี้
                </label>
              ) : null}
              <button
                className="button button-primary"
                name="mode"
                value="confirm"
                disabled={
                  !preview.changes.length ||
                  (preview.conflicts > 0 && !overwrite)
                }
              >
                ยืนยันนำเข้าคะแนนที่ถูกต้อง
              </button>
            </div>
          ) : null}
        </fieldset>
        {pending ? <p role="status">กำลังตรวจสอบ…</p> : null}
        {state.error ? (
          <p className="form-message form-message-error" role="alert">
            {state.error}
          </p>
        ) : null}
        {state.message ? (
          <p className="form-message" role="status">
            {state.message}
          </p>
        ) : null}
      </form>
    </section>
  );
}
export function GradebookTools({
  offeringId,
  categories,
  totalWeight,
  assessments,
  scores,
  students,
  editable,
}: {
  offeringId: string;
  categories: AssessmentCategoryRecord[];
  totalWeight: number;
  assessments: ScoreAssessment[];
  scores: SavedScore[];
  students: RosterStudent[];
  editable: boolean;
}) {
  const [panel, setPanel] = useState<
    "assignment" | "categories" | "excel" | null
  >(null);
  const [dirty, setDirty] = useState(false);
  return (
    <>
      <section className="gradebook-toolbar" aria-label="เครื่องมือสมุดคะแนน">
        <button
          type="button"
          className="button button-primary"
          disabled={!editable || dirty}
          onClick={() => setPanel(panel === "assignment" ? null : "assignment")}
          aria-expanded={panel === "assignment"}
        >
          ＋ เพิ่มงาน
        </button>
        <button
          type="button"
          className="button button-secondary"
          disabled={!editable || dirty}
          onClick={() => setPanel(panel === "categories" ? null : "categories")}
          aria-expanded={panel === "categories"}
        >
          หมวดคะแนน
        </button>
        <button
          type="button"
          className="button button-secondary"
          disabled={!editable || dirty}
          onClick={() => setPanel(panel === "excel" ? null : "excel")}
          aria-expanded={panel === "excel"}
        >
          Excel
        </button>
        <span
          className={totalWeight === 100 ? "status-good" : "status-waiting"}
        >
          น้ำหนักรวม {totalWeight}%
          {totalWeight !== 100 ? " · ปรับให้ครบ 100% ก่อนยืนยันผล" : ""}
        </span>
      </section>
      {dirty ? (
        <p role="status">
          มีคะแนนที่ยังไม่บันทึก กรุณาบันทึกก่อนเพิ่มงาน จัดหมวด หรือนำเข้า
          Excel
        </p>
      ) : null}
      {panel === "assignment" ? (
        <section className="setup-form-panel">
          <h2>เพิ่มงานแล้วกรอกคะแนนได้ทันที</h2>
          <SetupForm
            offeringId={offeringId}
            categories={categories}
            blocked={!editable || dirty}
          />
        </section>
      ) : null}
      {panel === "categories" ? (
        <aside className="category-side-panel" aria-label="จัดหมวดคะแนน">
          <div className="heading-row">
            <h2>หมวดคะแนน</h2>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setPanel(null)}
            >
              ปิด
            </button>
          </div>
          <p>
            กรอกคะแนนได้แม้น้ำหนักยังไม่ครบ 100% · น้ำหนักรวม {totalWeight}%
          </p>
          {categories
            .filter((c) => c.isActive)
            .map((c) => (
              <SetupForm
                key={c.id}
                offeringId={offeringId}
                category={c}
                blocked={!editable || dirty}
              />
            ))}
          <SetupForm offeringId={offeringId} blocked={!editable || dirty} />
          <Link href={`/classes/${offeringId}/assessments`}>
            จัดการงานและหมวดเพิ่มเติม
          </Link>
        </aside>
      ) : null}
      {panel === "excel" ? (
        <ExcelPanel offeringId={offeringId} blocked={!editable || dirty} />
      ) : null}
      {!assessments.length ? (
        <p className="info-panel">
          ยังไม่มีงาน กด “เพิ่มงาน” เพื่อเริ่มกรอกคะแนน ·
          รายชื่อนักเรียนพร้อมแล้ว
        </p>
      ) : null}
      <ScoreGrid
        key={assessments.map((a) => a.id).join()}
        offeringId={offeringId}
        students={students}
        assessments={assessments}
        scores={scores}
        editable={editable}
        onDirtyChange={setDirty}
      />
    </>
  );
}
