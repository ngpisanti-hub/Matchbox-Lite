"use client";

import { useActionState } from "react";

import { updatePassword, type ResetPasswordState } from "./actions";

const initialState: ResetPasswordState = {};

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(
    updatePassword,
    initialState,
  );

  return (
    <form action={action} className="auth-form">
      <label className="field">
        <span>รหัสผ่านใหม่</span>
        <input
          autoComplete="new-password"
          minLength={8}
          name="password"
          required
          type="password"
        />
      </label>
      <label className="field">
        <span>ยืนยันรหัสผ่านใหม่</span>
        <input
          autoComplete="new-password"
          minLength={8}
          name="confirmation"
          required
          type="password"
        />
      </label>

      {state.error ? (
        <p aria-live="polite" className="form-message form-message-error">
          {state.error}
        </p>
      ) : null}

      <button className="button button-primary" disabled={pending} type="submit">
        {pending ? "กำลังบันทึก…" : "ตั้งรหัสผ่านใหม่"}
      </button>
    </form>
  );
}
