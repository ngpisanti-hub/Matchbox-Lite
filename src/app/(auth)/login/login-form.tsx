"use client";

import Link from "next/link";
import { useActionState } from "react";

import { login, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(login, initialState);

  return (
    <form action={action} className="auth-form">
      <label className="field">
        <span>อีเมล</span>
        <input
          autoComplete="email"
          inputMode="email"
          name="email"
          placeholder="name@school.ac.th"
          required
          type="email"
        />
      </label>

      <label className="field">
        <span>รหัสผ่าน</span>
        <input
          autoComplete="current-password"
          name="password"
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
        {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
      </button>

      <Link className="text-link" href="/forgot-password">
        ลืมรหัสผ่าน
      </Link>
    </form>
  );
}
