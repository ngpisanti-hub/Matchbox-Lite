"use client";

import { useActionState } from "react";

import { createAccountWithLink, updateAccount, type AccountLinkState } from "@/app/(protected)/admin/accounts/actions";
import type { AccountTeacher, ManagedAccount } from "@/lib/admin/account-admin";
import { CopyAccountLink } from "./account-link";

type Props = {
  account?: ManagedAccount;
  teachers: AccountTeacher[];
};

function teacherName(teacher: AccountTeacher) {
  return teacher.display_name || [teacher.title_th, teacher.first_name_th, teacher.last_name_th].filter(Boolean).join("");
}

export function AccountForm({ account, teachers }: Props) {
  const [state, createAction, pending] = useActionState<AccountLinkState, FormData>(createAccountWithLink, {});
  const availableTeachers = teachers.filter(
    (teacher) => !teacher.profile_id || teacher.profile_id === account?.id,
  );

  return (
    <form action={account ? updateAccount : createAction} className="setup-form account-form">
      {account ? <input name="target_user_id" type="hidden" value={account.id} /> : null}
      <div className="form-grid">
        <label className="field">
          <span>ชื่อที่แสดง *</span>
          <input defaultValue={account?.displayName} name="display_name" required />
        </label>
        <label className="field">
          <span>อีเมลเข้าสู่ระบบ *</span>
          <input autoComplete="email" defaultValue={account?.email} name="email" required type="email" />
          <small>อีเมลต้องไม่ซ้ำ เจ้าของบัญชีตั้งรหัสผ่านด้วยตนเองผ่านลิงก์</small>
        </label>
      </div>

      <fieldset className="account-fieldset">
        <legend>บทบาท *</legend>
        <label className="batch-check-option">
          <input defaultChecked={account?.roles.includes("ADMIN")} name="roles" type="checkbox" value="ADMIN" />
          ผู้ดูแลระบบ (ADMIN)
        </label>
        <label className="batch-check-option">
          <input defaultChecked={account?.roles.includes("TEACHER")} name="roles" type="checkbox" value="TEACHER" />
          ครูผู้สอน (TEACHER)
        </label>
      </fieldset>

      <fieldset className="account-fieldset account-teacher-list">
        <legend>เชื่อมข้อมูลครู</legend>
        {availableTeachers.map((teacher) => (
          <label className="batch-check-option" key={teacher.id}>
            <input
              defaultChecked={account?.teacherIds.includes(teacher.id)}
              name="teacher_ids"
              type="checkbox"
              value={teacher.id}
            />
            <span>
              <strong>{teacher.teacher_code}</strong> · {teacherName(teacher)}
              {!teacher.is_active ? " (ไม่ใช้งาน)" : ""}
            </span>
          </label>
        ))}
        {!availableTeachers.length ? <p className="batch-empty">ไม่มีข้อมูลครูที่ว่างสำหรับเชื่อมบัญชี</p> : null}
        <small>บัญชีที่มีบทบาทครูต้องเลือกอย่างน้อยหนึ่งรายการ และหนึ่งบัญชีเชื่อมครูได้หลายรายการ</small>
      </fieldset>

      <div className="form-actions">
        {!account ? <label className="field"><span>วิธีส่งคำเชิญ</span><select name="delivery" defaultValue="manual-link"><option value="manual-link">สร้างลิงก์เพื่อคัดลอก (ไม่ส่งอีเมล)</option><option value="email">ส่งคำเชิญทางอีเมล</option></select></label> : null}
        <button className="button button-primary" type="submit" disabled={!account && pending}>
          {account ? "บันทึกบัญชี" : pending ? "กำลังสร้างบัญชี…" : "สร้างบัญชี"}
        </button>
      </div>
      {!account && state.error ? <p className="form-message form-message-error" role="alert">{state.error}</p> : null}
      {!account && state.success ? <p className="form-message form-message-success" role="status">{state.success}</p> : null}
      {!account && state.actionLink ? <CopyAccountLink key={state.actionLink} actionLink={state.actionLink} /> : null}
    </form>
  );
}
