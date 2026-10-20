"use client";
import { useActionState, useState } from "react";
import { displayScore, type GradingPolicy } from "@/lib/academic/results";
import { changeGradingPolicy, type PolicyState } from "./actions";
export function PolicyForm({
  yearId,
  policy,
}: {
  yearId: string;
  policy: GradingPolicy;
}) {
  const [enabled, setEnabled] = useState(policy.rounding_enabled);
  const [places, setPlaces] = useState(policy.decimal_places);
  const [state, action, pending] = useActionState(
    changeGradingPolicy,
    {} as PolicyState,
  );
  const [approvedFingerprint, setApprovedFingerprint] = useState<string | null>(
    null,
  );
  const preview =
    state.preview?.rounding_enabled === enabled &&
    state.preview?.decimal_places === places
      ? state.preview
      : undefined;
  const approved = !!preview && approvedFingerprint === preview.fingerprint;
  return (
    <form action={action} className="setup-form-panel">
      <input name="academic_year_id" type="hidden" value={yearId} />
      <input name="decimal_places" type="hidden" value={places} />
      <input
        name="fingerprint"
        type="hidden"
        value={preview?.fingerprint ?? ""}
      />
      <fieldset disabled={pending} className="policy-fields">
        <h2>วิธีคำนวณผลการเรียน</h2>
        <p>
          รวมคะแนนตามน้ำหนักหมวด · เกณฑ์มาตรฐาน 0–100 · เกรด 0 / 1 / 1.5 / 2 /
          2.5 / 3 / 3.5 / 4
        </p>
        <label className="conflict-confirm">
          <input
            type="checkbox"
            name="rounding_enabled"
            value="yes"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          เปิดการปัดคะแนนรวมจริงก่อนเทียบเกรด
        </label>
        <label className="field">
          จำนวนทศนิยม
          <select
            disabled={!enabled}
            value={places}
            onChange={(e) => setPlaces(Number(e.target.value))}
          >
            <option value={0}>0 ตำแหน่ง</option>
            <option value={1}>1 ตำแหน่ง</option>
            <option value={2}>2 ตำแหน่ง</option>
          </select>
        </label>
        <p>
          {enabled
            ? `ปัดคะแนนรวมครั้งเดียวเป็น ${places} ตำแหน่ง ด้วย ROUND_HALF_UP (ตั้งแต่ครึ่งขึ้นไปปัดขึ้น) แล้วจึงเทียบเกรด`
            : "ไม่ปัดคะแนนรวม ใช้ค่าจริงเทียบเกรด"}{" "}
          · ไม่ปัดระหว่างคำนวณแต่ละหมวด
        </p>
        <button className="button button-secondary" name="mode" value="preview">
          {pending ? "กำลังตรวจสอบ…" : "ดูผลกระทบก่อนบันทึก"}
        </button>
        {preview ? (
          <section className="import-preview" aria-live="polite">
            <h3>ผลกระทบต่อนโยบาย v{preview.current_policy.version}</h3>
            <p>
              คะแนน/เกรดเปลี่ยน {preview.changes.length} คน ·
              รายวิชาที่ใช้งานแล้ว {preview.used_courses} · รายวิชาที่เก็บผลเดิม{" "}
              {preview.preserved_courses}
            </p>
            <p>
              การยืนยันจะสร้างนโยบายรุ่นใหม่สำหรับปีนี้ ผลที่ส่ง ยืนยัน
              หรือล็อกไว้จะไม่ถูกคำนวณใหม่
            </p>
            <details>
              <summary>ดูรายการเปลี่ยนแปลง ({preview.changes.length})</summary>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>นักเรียน</th>
                      <th>รายวิชา</th>
                      <th>คะแนนเดิม</th>
                      <th>คะแนนใหม่</th>
                      <th>เกรดเดิม → ใหม่</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.changes.map((c, i) => (
                      <tr key={i}>
                        <td>
                          {c.student_name} ({c.student_code})
                        </td>
                        <td>
                          <a href={`/classes/${c.offering_id}/results`}>
                            ดูรายวิชา
                          </a>
                        </td>
                        <td title={c.before_score ?? ""}>
                          {displayScore(c.before_score)}
                        </td>
                        <td title={c.after_score ?? ""}>
                          {displayScore(c.after_score)}
                        </td>
                        <td>
                          {c.before_grade ?? "—"} → {c.after_grade ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
            {preview.used_courses > 0 ? (
              <label className="conflict-confirm">
                <input
                  type="checkbox"
                  name="acknowledge"
                  value="yes"
                  checked={approved}
                  onChange={(e) =>
                    setApprovedFingerprint(
                      e.target.checked ? preview.fingerprint : null,
                    )
                  }
                />
                ตรวจสอบผลกระทบและยืนยันเปลี่ยนนโยบายที่ใช้งานแล้ว
              </label>
            ) : null}
            <button
              className="button button-primary"
              name="mode"
              value="confirm"
              disabled={preview.used_courses > 0 && !approved}
            >
              ยืนยันบันทึกนโยบาย
            </button>
          </section>
        ) : null}
      </fieldset>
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
  );
}
