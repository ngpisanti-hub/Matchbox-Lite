"use client";

import { useActionState, useState } from "react";

import { generateAccountLink, type AccountLinkState } from "@/app/(protected)/admin/accounts/actions";

export function CopyAccountLink({ actionLink }: { actionLink: string }) {
  const [notice, setNotice] = useState("");
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(actionLink);
      setNotice("คัดลอกแล้ว ส่งให้เจ้าของบัญชีเป็นการส่วนตัว");
    } catch {
      setNotice("กรุณาเลือกลิงก์ในช่องด้านล่างและคัดลอกด้วยตนเอง");
    }
  }

  return (
    <div className="account-link-panel">
      <label className="field"><span>ลิงก์ตั้งรหัสผ่าน</span><textarea readOnly value={actionLink} rows={3} onFocus={(event) => event.currentTarget.select()} /></label>
      <p>ส่งเฉพาะเจ้าของบัญชี ลิงก์ใช้ได้ครั้งเดียวและหมดอายุตามเวลาที่ระบบกำหนด</p>
      <div className="form-actions">
        <button className="button button-primary" type="button" onClick={copy}>คัดลอกลิงก์</button>
        <button className="button button-quiet" type="button" onClick={() => setHidden(true)}>ซ่อนลิงก์</button>
      </div>
      {notice ? <p role="status">{notice}</p> : null}
    </div>
  );
}

export function AccountLinkButton({ accountId, invited }: { accountId: string; invited: boolean }) {
  const [state, action, pending] = useActionState<AccountLinkState, FormData>(generateAccountLink, {});
  return (
    <div className="account-link-control">
      <form action={action}>
        <input type="hidden" name="target_user_id" value={accountId} />
        <button className="button button-secondary" type="submit" disabled={pending}>
          {pending ? "กำลังสร้างลิงก์…" : invited ? "สร้างลิงก์ตั้งรหัสผ่าน" : "สร้างลิงก์รีเซ็ตรหัสผ่าน"}
        </button>
      </form>
      {state.error ? <p className="form-message form-message-error" role="alert">{state.error}</p> : null}
      {state.actionLink ? <CopyAccountLink key={state.actionLink} actionLink={state.actionLink} /> : null}
    </div>
  );
}
