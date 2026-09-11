"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">เกิดข้อผิดพลาด</p>
        <h1>ระบบไม่สามารถแสดงหน้านี้ได้</h1>
        <p className="auth-description">ลองใหม่อีกครั้ง หากยังพบปัญหาโปรดแจ้งผู้ดูแลระบบ</p>
        <button className="button button-primary" onClick={reset} type="button">
          ลองใหม่
        </button>
      </section>
    </main>
  );
}
