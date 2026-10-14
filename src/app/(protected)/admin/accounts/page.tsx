import Link from "next/link";

import { sendAccountEmail, setAccountEnabled } from "./actions";
import { AccountForm } from "@/components/admin/account-form";
import { AccountLinkButton } from "@/components/admin/account-link";
import { invokeAccountAdmin, type AccountAdminData, type AccountStatus } from "@/lib/admin/account-admin";
import { requireRole } from "@/lib/auth/context";

type Props = {
  searchParams: Promise<{ error?: string; success?: string }>;
};

const statusLabels: Record<AccountStatus, string> = {
  ACTIVE: "ใช้งาน",
  INVITED: "รอตอบรับคำเชิญ",
  DISABLED: "ปิดใช้งาน",
};

const eventLabels: Record<string, string> = {
  INVITE: "สร้างและเชิญบัญชี",
  LINK_EXISTING: "เชื่อมบัญชีเดิม",
  UPDATE: "แก้ไขบัญชี",
  DISABLE: "ปิดใช้งานบัญชี",
  ENABLE: "เปิดใช้งานบัญชี",
  RESEND_INVITE: "ส่งคำเชิญอีกครั้ง",
  SEND_PASSWORD_RESET: "ส่งลิงก์รีเซ็ตรหัสผ่าน",
};

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(new Date(value));
}

export default async function AccountsPage({ searchParams }: Props) {
  const [context, query] = await Promise.all([requireRole("ADMIN"), searchParams]);
  let data: AccountAdminData;
  try {
    data = await invokeAccountAdmin<AccountAdminData>({ operation: "list", schoolId: context.school.id });
  } catch (error) {
    return (
      <div className="page-stack">
        <nav className="breadcrumbs"><Link href="/admin">ตั้งค่าข้อมูล</Link><span>/</span><span>บัญชีผู้ใช้</span></nav>
        <section className="page-heading"><p className="eyebrow">STAGE 4C · ACCOUNT MANAGEMENT</p><h1>บัญชีผู้ใช้</h1></section>
        <p className="form-message form-message-error" role="alert">
          {error instanceof Error ? error.message : "ไม่สามารถโหลดบัญชีผู้ใช้ได้"}
        </p>
      </div>
    );
  }

  const accountById = new Map(data.accounts.map((account) => [account.id, account]));

  return (
    <div className="page-stack setup-page">
      <nav className="breadcrumbs"><Link href="/admin">ตั้งค่าข้อมูล</Link><span>/</span><span>บัญชีผู้ใช้</span></nav>
      <section className="page-heading heading-row">
        <div>
          <p className="eyebrow">STAGE 4C · ACCOUNT MANAGEMENT</p>
          <h1>บัญชีผู้ใช้</h1>
          <p>เชิญผู้ใช้ กำหนดหลายบทบาท เชื่อมข้อมูลครู และปิดใช้งานโดยไม่ลบประวัติ</p>
        </div>
        <span className="record-count">{data.accounts.length} บัญชี</span>
      </section>

      {query.success ? <p className="form-message form-message-success" role="status">{query.success}</p> : null}
      {query.error ? <p className="form-message form-message-error" role="alert">{query.error}</p> : null}

      <section className="setup-form-panel">
        <div className="panel-heading">
          <div><p className="eyebrow">INVITE ACCOUNT</p><h2>เพิ่มบัญชีผู้ใช้</h2><p className="panel-description">ระบบจัดการคำเชิญและรหัสผ่านผ่าน Supabase Auth โดยผู้ดูแลไม่เห็นรหัสผ่านของผู้ใช้</p></div>
        </div>
        <AccountForm teachers={data.teachers.filter((teacher) => !teacher.profile_id)} />
      </section>

      <section className="records-panel">
        <div className="panel-heading records-heading"><div><p className="eyebrow">SCHOOL ACCOUNTS</p><h2>บัญชีทั้งหมด</h2></div></div>
        <div className="account-list">
          {data.accounts.map((account) => {
            const linkedTeachers = data.teachers.filter((teacher) => account.teacherIds.includes(teacher.id));
            return (
              <article className="account-card" key={account.id}>
                <div className="account-summary">
                  <div>
                    <div className="account-title-row"><h3>{account.displayName}</h3><span className={`record-status status-${account.status.toLowerCase()}`}>{statusLabels[account.status]}</span></div>
                    <p>{account.email}</p>
                    <div className="account-tags">
                      {account.roles.map((role) => <span key={role}>{role}</span>)}
                      {linkedTeachers.map((teacher) => <span key={teacher.id}>{teacher.teacher_code}</span>)}
                    </div>
                  </div>
                  <div className="account-dates"><span>เข้าสู่ระบบล่าสุด</span><strong>{formatDate(account.lastSignInAt)}</strong></div>
                </div>

                <div className="account-actions">
                  {account.status !== "DISABLED" ? <AccountLinkButton accountId={account.id} invited={account.status === "INVITED"} /> : null}
                  <details className="account-edit-details">
                    <summary className="button button-secondary">แก้ไขบัญชี</summary>
                    <div className="account-edit-panel"><AccountForm account={account} teachers={data.teachers} /></div>
                  </details>
                  <form action={sendAccountEmail}>
                    <input name="target_user_id" type="hidden" value={account.id} />
                    <input name="operation" type="hidden" value={account.status === "INVITED" ? "resend-invite" : "send-password-reset"} />
                    <button className="button button-secondary" type="submit">{account.status === "INVITED" ? "ส่งคำเชิญอีกครั้ง" : "ส่งลิงก์รีเซ็ตรหัสผ่าน"}</button>
                  </form>
                  <form action={setAccountEnabled}>
                    <input name="target_user_id" type="hidden" value={account.id} />
                    <input name="enabled" type="hidden" value={account.status === "DISABLED" ? "true" : "false"} />
                    <button className={`button ${account.status === "DISABLED" ? "button-secondary" : "button-danger"}`} type="submit">
                      {account.status === "DISABLED" ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                    </button>
                  </form>
                </div>
              </article>
            );
          })}
          {!data.accounts.length ? <div className="empty-state"><p>ยังไม่มีบัญชีผู้ใช้ของโรงเรียน</p></div> : null}
        </div>
      </section>

      <section className="records-panel">
        <div className="panel-heading records-heading"><div><p className="eyebrow">AUDIT TRAIL</p><h2>กิจกรรมบัญชีล่าสุด</h2></div></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>เวลา</th><th>การดำเนินการ</th><th>บัญชี</th></tr></thead><tbody>
          {data.events.map((event) => <tr key={event.id}><td>{formatDate(event.created_at)}</td><td>{event.details?.delivery === "manual-link" ? event.action === "SEND_PASSWORD_RESET" ? "สร้างลิงก์รีเซ็ตรหัสผ่าน" : event.action === "RESEND_INVITE" ? "สร้างลิงก์ตั้งรหัสผ่าน" : "สร้าง/เชื่อมบัญชี (ไม่ส่งอีเมล)" : eventLabels[event.action] ?? event.action}</td><td>{accountById.get(event.target_user_id ?? "")?.displayName ?? event.target_email ?? "—"}</td></tr>)}
        </tbody></table></div>
        {!data.events.length ? <div className="empty-state compact-empty"><p>ยังไม่มีกิจกรรมจัดการบัญชี</p></div> : null}
      </section>
    </div>
  );
}
