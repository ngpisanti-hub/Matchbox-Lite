import Link from "next/link";

import { DeleteRecordButton } from "@/components/admin/delete-record-button";
import { statusLabels, type SetupModule } from "@/lib/admin/setup-config";
import type { SetupRecord } from "@/lib/admin/setup-data";

function dateLabel(value: string | number | boolean | null) {
  if (typeof value !== "string" || !value) return "—";
  return new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function cellValue(record: SetupRecord, key: string) {
  if (key === "date_range") return `${dateLabel(record.start_date)} – ${dateLabel(record.end_date)}`;
  const value = record[key];
  if (key === "status" || key === "is_active" || key === "gender" || key === "account_status") {
    const lookup = value === null ? "" : String(value);
    return statusLabels[lookup] ?? (lookup || "ไม่ระบุ");
  }
  return value === null || value === "" ? "—" : String(value);
}

function statusClass(record: SetupRecord, key: string) {
  if (!["status", "is_active", "account_status"].includes(key)) return "";
  const value = String(record[key]);
  return ["ACTIVE", "true"].includes(value) ? "status-good" : value === "PLANNED" || value === "INVITED" ? "status-waiting" : "status-muted";
}

export function SetupTable({ module, records }: { module: SetupModule; records: SetupRecord[] }) {
  if (!records.length) {
    return (
      <div className="empty-state compact-empty">
        <span aria-hidden="true">{module.icon}</span>
        <h2>ยังไม่มีข้อมูล{module.title}</h2>
        <p>ใช้แบบฟอร์มด้านบนเพื่อเพิ่มรายการแรก</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {module.columns.map((column) => <th key={column.key}>{column.label}</th>)}
            <th className="actions-column">จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id}>
              {module.columns.map((column) => (
                <td key={column.key}>
                  {statusClass(record, column.key) ? (
                    <span className={`record-status ${statusClass(record, column.key)}`}>{cellValue(record, column.key)}</span>
                  ) : cellValue(record, column.key)}
                </td>
              ))}
              <td>
                <div className="table-actions">
                  <Link className="table-action" href={`/admin/setup/${module.key}?edit=${record.id}`}>แก้ไข</Link>
                  <DeleteRecordButton id={record.id} moduleKey={module.key} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
