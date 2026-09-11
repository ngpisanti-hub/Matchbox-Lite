import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">404</p>
        <h1>ไม่พบหน้าที่ต้องการ</h1>
        <Link className="button button-primary" href="/dashboard">
          กลับไปหน้าหลัก
        </Link>
      </section>
    </main>
  );
}
