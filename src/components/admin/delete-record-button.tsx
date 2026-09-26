"use client";

import { deleteSetupRecord } from "@/app/(protected)/admin/setup/actions";
import type { SetupModuleKey } from "@/lib/admin/setup-config";

export function DeleteRecordButton({ id, moduleKey }: { id: string; moduleKey: SetupModuleKey }) {
  return (
    <form action={deleteSetupRecord}>
      <input name="module" type="hidden" value={moduleKey} />
      <input name="id" type="hidden" value={id} />
      <button
        className="table-action table-action-danger"
        onClick={(event) => {
          if (!window.confirm("ลบเฉพาะรายการที่สร้างผิดและยังไม่เคยถูกใช้งาน ยืนยันการลบรายการนี้หรือไม่?")) {
            event.preventDefault();
          }
        }}
        type="submit"
      >
        ลบ
      </button>
    </form>
  );
}
