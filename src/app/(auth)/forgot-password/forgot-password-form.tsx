"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  requestPasswordReset,
  type ForgotPasswordState,
} from "./actions";

const initialState: ForgotPasswordState = {};

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    requestPasswordReset,
    initialState,
  );

  return (
    <form action={action} className="auth-form">
      <label className="field">
        <span>อีเมล</span>
        <input autoComplete="email" name="email" required type="email" />
      </label>

      {state.error ? (
        <p aria-live="polite" className="form-message form-message-error">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p aria-live="polite" className="form-message form-message-success">
          {state.success}
        </p>
      ) : null}

      <button className="button button-primary" disabled={pending} type="submit">
        {pending ? "กำลังส่ง…" : "ส่งลิงก์รีเซ็ตรหัสผ่าน"}
      </button>
      <Link className="text-link" href="/login">
        กลับไปหน้าเข้าสู่ระบบ
      </Link>
      <p>หากส่งอีเมลไม่ได้ กรุณาติดต่อผู้ดูแลโรงเรียนเพื่อรับลิงก์ตั้งรหัสผ่านเป็นการส่วนตัว</p>
    </form>
  );
}
