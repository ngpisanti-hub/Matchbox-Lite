import { AuthCard } from "@/components/auth-card";

import { ResetPasswordForm } from "./reset-password-form";

export default function ResetPasswordPage() {
  return (
    <main className="auth-page">
      <AuthCard
        eyebrow="ความปลอดภัยของบัญชี"
        title="ตั้งรหัสผ่านใหม่"
        description="ใช้รหัสผ่านที่คาดเดายากและไม่ซ้ำกับบริการอื่น"
      >
        <ResetPasswordForm />
      </AuthCard>
    </main>
  );
}
