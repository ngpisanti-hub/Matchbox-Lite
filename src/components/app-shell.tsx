import Link from "next/link";
import type { ReactNode } from "react";

import { signOut } from "@/app/auth/actions";
import type { UserContext } from "@/lib/auth/context";

type AppShellProps = {
  children: ReactNode;
  context: UserContext;
};

const roleLabels = {
  ADMIN: "ผู้ดูแลระบบ",
  TEACHER: "ครูผู้สอน",
} as const;

export function AppShell({ children, context }: AppShellProps) {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Link className="sidebar-brand" href="/dashboard">
          <span className="brand-mark brand-mark-small" aria-hidden="true">
            M
          </span>
          <span>
            <strong>Matchbox</strong>
            <small>Lite</small>
          </span>
        </Link>

        <nav aria-label="เมนูหลัก" className="main-nav">
          <Link href="/dashboard">ภาพรวม</Link>
          {context.roles.includes("ADMIN") ? (
            <><Link href="/admin">ตั้งค่าข้อมูล</Link><Link href="/admin/classes">จัดชั้นเรียน</Link><Link href="/admin/accounts">บัญชีผู้ใช้</Link><Link href="/admin/settings/grading-policy">นโยบายการให้เกรด</Link></>
          ) : null}
          {context.roles.includes("TEACHER") ? (
            <Link href="/teacher">พื้นที่ครู</Link>
          ) : null}
        </nav>

        <div className="sidebar-account">
          <p>{context.displayName}</p>
          <span>{context.roles.map((role) => roleLabels[role]).join(" · ")}</span>
          <Link className="sidebar-account-link" href="/account/password">เปลี่ยนรหัสผ่าน</Link>
          <form action={signOut}>
            <button className="button button-quiet" type="submit">
              ออกจากระบบ
            </button>
          </form>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div>
            <p className="eyebrow">{context.school.code}</p>
            <strong>{context.school.name_th}</strong>
          </div>
          <span className="status-pill">ระบบพัฒนา</span>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
