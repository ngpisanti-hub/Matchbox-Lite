"use client";

import { useActionState } from "react";

import { changePassword, type ChangePasswordState } from "./actions";

const initialState: ChangePasswordState = {};

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, initialState);
  return (
    <form action={action} className="setup-form password-form">
      <label className="field"><span>รหัสผ่านปัจจุบัน *</span><input autoComplete="current-password" name="current_password" required type="password" /></label>
      <label className="field"><span>รหัสผ่านใหม่ *</span><input autoComplete="new-password" minLength={8} name="password" required type="password" /><small>อย่างน้อย 8 ตัวอักษร และควรไม่ซ้ำกับบริการอื่น</small></label>
      <label className="field"><span>ยืนยันรหัสผ่านใหม่ *</span><input autoComplete="new-password" minLength={8} name="confirmation" required type="password" /></label>
      {state.error ? <p className="form-message form-message-error" role="alert">{state.error}</p> : null}
      <div className="form-actions"><button className="button button-primary" disabled={pending} type="submit">{pending ? "กำลังเปลี่ยน…" : "เปลี่ยนรหัสผ่าน"}</button></div>
    </form>
  );
}
