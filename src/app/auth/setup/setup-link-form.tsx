"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { readSetupToken, redeemSetupToken, type SetupToken } from "@/lib/auth/manual-link";
import { createClient } from "@/lib/supabase/client";

export function SetupLinkForm() {
  const token = useRef<SetupToken | null>(null);
  const loaded = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    token.current = readSetupToken(window.location.hash);
    window.history.replaceState(null, "", "/auth/setup");
  }, []);

  async function accept() {
    if (pending) return;
    setPending(true);
    try {
      if (token.current && await redeemSetupToken(token.current, createClient().auth)) {
        token.current = null;
        window.location.replace("/reset-password");
      } else {
        setError("ลิงก์ไม่ถูกต้อง ใช้แล้ว หรือหมดอายุ กรุณาขอลิงก์ใหม่จากผู้ดูแล");
        setPending(false);
      }
    } catch {
      setError("ไม่สามารถยืนยันลิงก์ได้ในขณะนี้ กรุณาลองใหม่");
      setPending(false);
    }
  }

  return (
    <div className="auth-form">
      {error ? <p className="form-message form-message-error" role="alert">{error}</p> : null}
      <button className="button button-primary" disabled={pending} type="button" onClick={accept}>{pending ? "กำลังยืนยัน…" : "ตั้งรหัสผ่าน"}</button>
      <Link className="text-link" href="/login">กลับไปหน้าเข้าสู่ระบบ</Link>
    </div>
  );
}
