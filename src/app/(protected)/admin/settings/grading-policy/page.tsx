import Link from "next/link";
import { requireRole } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import type { GradingPolicy } from "@/lib/academic/results";
import { PolicyForm } from "./policy-form";
export default async function GradingPolicyPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const context = await requireRole("ADMIN");
  const query = await searchParams;
  const client = await createClient();
  const { data: years, error } = await client
    .from("academic_years")
    .select("id,name,status")
    .eq("school_id", context.school.id)
    .order("start_date", { ascending: false });
  if (error) throw new Error("โหลดปีการศึกษาไม่สำเร็จ");
  const year =
    years?.find((y) => y.id === query.year) ??
    years?.find((y) => y.status === "ACTIVE") ??
    years?.[0];
  const { data: policies, error: policyError } = year
    ? await client
        .from("grading_policies")
        .select("*")
        .eq("school_id", context.school.id)
        .eq("academic_year_id", year.id)
        .order("version", { ascending: false })
    : { data: [], error: null };
  if (policyError) throw new Error("โหลดนโยบายไม่สำเร็จ");
  const policy = policies?.[0];
  return (
    <div className="page-stack">
      <nav className="breadcrumbs">
        <Link href="/admin">ตั้งค่า</Link>
        <span>/</span>
        <span>นโยบายการให้เกรด</span>
      </nav>
      <section className="page-heading">
        <h1>นโยบายการให้เกรด</h1>
        <p>กำหนดนโยบายตามปีการศึกษา โดยผู้ดูแลระบบเท่านั้น</p>
      </section>
      <nav className="gradebook-toolbar" aria-label="ปีการศึกษา">
        {years?.map((y) => (
          <Link
            key={y.id}
            className={`button ${year?.id === y.id ? "button-primary" : "button-secondary"}`}
            href={`?year=${y.id}`}
          >
            {y.name}
          </Link>
        ))}
      </nav>
      {year && policy ? (
        <>
          <p>
            ปีการศึกษา {year.name} · นโยบายปัจจุบัน v{policy.version}
          </p>
          <PolicyForm
            key={policy.id}
            yearId={year.id}
            policy={policy as GradingPolicy}
          />
          <details className="records-panel">
            <summary>ประวัตินโยบาย ({policies?.length})</summary>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>รุ่น</th>
                    <th>การปัดคะแนน</th>
                    <th>วันที่บันทึก</th>
                  </tr>
                </thead>
                <tbody>
                  {policies?.map((p) => (
                    <tr key={p.id}>
                      <td>v{p.version}</td>
                      <td>
                        {p.rounding_enabled
                          ? `${p.decimal_places} ตำแหน่ง · ROUND_HALF_UP`
                          : "ไม่ปัด"}
                      </td>
                      <td>
                        {new Date(p.created_at).toLocaleString("th-TH", {
                          timeZone: "Asia/Bangkok",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <section className="empty-state">
          <h2>ยังไม่มีปีการศึกษา</h2>
          <Link href="/admin/setup/academic-years">ตั้งค่าปีการศึกษา</Link>
        </section>
      )}
    </div>
  );
}
