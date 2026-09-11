import { AuthCard } from "@/components/auth-card";

import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <AuthCard
        eyebrow="MATCHBOX LITE"
        title="ยินดีต้อนรับกลับ"
        description="เข้าสู่ระบบด้วยบัญชีที่ผู้ดูแลโรงเรียนสร้างให้"
      >
        <LoginForm />
      </AuthCard>
    </main>
  );
}
