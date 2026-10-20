"use client";
import { useState } from "react";
import {
  displayGrade,
  displayScore,
  resultIssueLabels,
  type ResultsWorkspace,
} from "@/lib/academic/results";
const statusLabels = {
  READY: "พร้อม",
  PROVISIONAL: "ผลชั่วคราว",
  BLOCKED: "ต้องแก้ไข",
  NO_RESULTS: "ยังไม่มีผล",
  HISTORICAL: "ผลที่บันทึกไว้",
};
export function ResultsTable({ workspace }: { workspace: ResultsWorkspace }) {
  const [onlyIssues, setOnlyIssues] = useState(false);
  const rows = onlyIssues
    ? workspace.rows.filter((r) => !r.ready)
    : workspace.rows;
  const ready = workspace.rows.filter((r) => r.ready).length;
  const policy = workspace.policy;
  return (
    <>
      <section className="info-panel">
        <div>
          <span>พร้อม</span>
          <strong>
            {ready} / {workspace.rows.length} คน
          </strong>
        </div>
        <div>
          <span>สถานะสมุดคะแนน</span>
          <strong>{workspace.gradebook_status}</strong>
        </div>
        <div>
          <span>นโยบาย</span>
          <strong>
            {policy
              ? `v${policy.version} · ${policy.rounding_enabled ? `ปัด ${policy.decimal_places} ตำแหน่ง` : "ไม่ปัด"}`
              : workspace.frozen
                ? "ใช้ฉบับที่บันทึกกับผล"
                : "—"}
          </strong>
        </div>
      </section>
      {workspace.frozen ? (
        <p className="form-message">
          แสดงผลจากฉบับที่บันทึกไว้ นโยบายใหม่จะไม่เปลี่ยนผลย้อนหลัง
        </p>
      ) : (
        <p className="form-message">
          ผลชั่วคราวแทนช่องไม่ให้คะแนน / ไม่ส่ง / ขาด / รอแก้ไขด้วย 0
          เพื่อดูตัวอย่างเท่านั้น สถานะคะแนนเดิมไม่เปลี่ยน ·
          ยกเว้นไม่นับในคะแนนเต็ม · ต้องแก้รายการค้างก่อนส่งผล
        </p>
      )}
      {workspace.issues?.length ? (
        <p className="form-message form-message-error" role="alert">
          {workspace.issues.map((i) => resultIssueLabels[i] ?? i).join(" · ")}
        </p>
      ) : null}
      {!workspace.rows.length ||
      workspace.rows.every((r) => r.status === "NO_RESULTS") ? (
        <section className="empty-state">
          <h2>ยังไม่มีผลการเรียน</h2>
          <p>เพิ่มงานและกรอกคะแนนในสมุดคะแนนก่อน</p>
        </section>
      ) : null}
      <label className="conflict-confirm">
        <input
          type="checkbox"
          checked={onlyIssues}
          onChange={(e) => setOnlyIssues(e.target.checked)}
        />
        แสดงเฉพาะที่ต้องตรวจแก้ ({workspace.rows.length - ready})
      </label>
      <section className="records-panel">
        <div className="table-wrap">
          <table className="data-table result-table">
            <thead>
              <tr>
                <th>เลขที่</th>
                <th>นักเรียน</th>
                <th>คะแนนคำนวณจริง</th>
                <th>คะแนนที่ใช้เทียบเกรด</th>
                <th>เกรด</th>
                <th>รายการค้าง</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.enrollment_id}>
                  <td>{row.enrollment_number ?? "—"}</td>
                  <td>
                    <strong>{row.student_name}</strong>
                    <small>{row.student_code}</small>
                  </td>
                  <td title={row.raw_score ?? ""}>
                    {displayScore(row.raw_score)}
                  </td>
                  <td title={row.final_score ?? ""}>
                    {displayScore(row.final_score)}
                  </td>
                  <td>
                    <strong>{displayGrade(row)}</strong>
                    {!row.ready && row.grade_value !== null ? (
                      <small>ชั่วคราว</small>
                    ) : null}
                  </td>
                  <td>{row.unresolved_count ?? "—"}</td>
                  <td>
                    <span
                      className={`record-status ${row.ready ? "status-good" : "status-waiting"}`}
                    >
                      {statusLabels[row.status]}
                    </span>
                    <details>
                      <summary>รายละเอียด</summary>
                      {row.policy ? (
                        <p>
                          นโยบาย v{row.policy.version} ·{" "}
                          {row.policy.rounding_enabled
                            ? `ปัด ${row.policy.decimal_places} ตำแหน่ง`
                            : "ไม่ปัด"}
                        </p>
                      ) : null}
                      <p>
                        ค่าจริง: {row.raw_score ?? "—"}
                        <br />
                        ค่าที่ใช้เทียบเกรด: {row.final_score ?? "—"}
                      </p>
                      {row.exact_numerator && row.exact_denominator ? (
                        <p>
                          ค่าอ้างอิงเต็ม (เศษส่วน): {row.exact_numerator} /{" "}
                          {row.exact_denominator}
                        </p>
                      ) : null}
                      {row.issues.map((i) => (
                        <p key={i}>{resultIssueLabels[i] ?? i}</p>
                      ))}
                      {row.categories.map((c) => (
                        <p key={c.id}>
                          {c.name} · น้ำหนัก {c.weight}% · ได้{" "}
                          {displayScore(c.earned)} /{" "}
                          {displayScore(c.applicable_max)} · ค้าง {c.unresolved}
                        </p>
                      ))}
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="muted">
        ตัวเลขในตารางแสดงย่อไม่เกิน 6 ตำแหน่ง เปิดรายละเอียดเพื่อดูค่าจริง
        ระบบใช้ค่าจริงตามนโยบายเทียบเกรด
      </p>
    </>
  );
}
