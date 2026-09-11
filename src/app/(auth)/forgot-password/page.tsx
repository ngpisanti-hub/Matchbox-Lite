import { AuthCard } from "@/components/auth-card";

import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="auth-page">
      <AuthCard
        eyebrow="ความปลอดภัยของบัญชี"
        title="รีเซ็ตรหัสผ่าน"
        description="กรอกอีเมลของบัญชี Matchbox ที่ผู้ดูแลสร้างให้"
      >
        <ForgotPasswordForm />
      </AuthCard>
    </main>
  );
}
