import type { Metadata } from "next";

import { AuthCard } from "@/components/auth-card";

import { EmailLinkSession } from "./email-link-session";

export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function AuthCallbackPage() {
  return (
    <main className="auth-page">
      <AuthCard
        eyebrow="ยืนยันบัญชี"
        title="กำลังตรวจสอบลิงก์"
        description="กรุณารอสักครู่ ระบบกำลังยืนยันบัญชีของคุณ"
      >
        <EmailLinkSession />
      </AuthCard>
    </main>
  );
}
