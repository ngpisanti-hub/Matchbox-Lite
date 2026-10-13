import Link from "next/link";

import { PasswordForm } from "./password-form";

export default function PasswordPage() {
  return (
    <div className="page-stack setup-page">
      <nav className="breadcrumbs"><Link href="/dashboard">ภาพรวม</Link><span>/</span><span>เปลี่ยนรหัสผ่าน</span></nav>
      <section className="page-heading"><p className="eyebrow">ACCOUNT SECURITY</p><h1>เปลี่ยนรหัสผ่าน</h1><p>ยืนยันรหัสผ่านปัจจุบันก่อนตั้งรหัสผ่านใหม่ ระบบจะให้ออกจากระบบหลังเปลี่ยนสำเร็จ</p></section>
      <section className="setup-form-panel password-panel"><div className="panel-heading"><div><h2>รหัสผ่านของฉัน</h2><p className="panel-description">ผู้ดูแลระบบของโรงเรียนไม่สามารถดูหรือตั้งรหัสผ่านแทนคุณได้</p></div></div><PasswordForm /></section>
    </div>
  );
}
