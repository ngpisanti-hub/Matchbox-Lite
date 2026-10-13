import { AuthCard } from "@/components/auth-card";

import { LoginForm } from "./login-form";

type Props = { searchParams: Promise<{ error?: string; password?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <main className="auth-page">
      <AuthCard
        eyebrow="MATCHBOX LITE"
        title="ยินดีต้อนรับกลับ"
        description="เข้าสู่ระบบด้วยบัญชีที่ผู้ดูแลโรงเรียนสร้างให้"
      >
        {params.password === "updated" ? <p className="form-message form-message-success" role="status">เปลี่ยนรหัสผ่านแล้ว กรุณาเข้าสู่ระบบอีกครั้ง</p> : null}
        {params.error === "invalid-link" ? <p className="form-message form-message-error" role="alert">ลิงก์ไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่</p> : null}
        <LoginForm />
      </AuthCard>
    </main>
  );
}
