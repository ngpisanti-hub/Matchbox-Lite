import Link from "next/link";

import { signOut } from "@/app/auth/actions";

export default function AccessDeniedPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark" aria-hidden="true">!</div>
        <p className="eyebrow">ไม่สามารถเข้าใช้งาน</p>
        <h1>บัญชีนี้ไม่มีสิทธิ์ที่ใช้งานอยู่</h1>
        <p className="auth-description">
          โปรดติดต่อผู้ดูแลโรงเรียนเพื่อตรวจสอบสถานะบัญชีและบทบาท
        </p>
        <div className="auth-form">
          <Link className="button button-secondary" href="/dashboard">
            ลองตรวจสอบอีกครั้ง
          </Link>
          <form action={signOut}>
            <button className="button button-quiet button-full" type="submit">
              ออกจากระบบ
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
