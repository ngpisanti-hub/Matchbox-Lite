import type { Metadata } from "next";
import { AuthCard } from "@/components/auth-card";
import { SetupLinkForm } from "./setup-link-form";

export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false, follow: false } };

export default function SetupLinkPage() {
  return (
    <main className="auth-page">
      <AuthCard eyebrow="ความปลอดภัยของบัญชี" title="เริ่มตั้งรหัสผ่าน" description="กดปุ่มด้านล่างเพื่อยืนยันลิงก์และตั้งรหัสผ่านด้วยตนเอง">
        <SetupLinkForm />
      </AuthCard>
    </main>
  );
}
