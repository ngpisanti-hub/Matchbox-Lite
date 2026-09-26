import Link from "next/link";
import { notFound } from "next/navigation";

import { SetupForm } from "@/components/admin/setup-form";
import { SetupTable } from "@/components/admin/setup-table";
import { requireRole } from "@/lib/auth/context";
import { isSetupModuleKey, setupModules } from "@/lib/admin/setup-config";
import { loadSetupOptions, loadSetupRecords } from "@/lib/admin/setup-data";

type PageProps = {
  params: Promise<{ module: string }>;
  searchParams: Promise<{ edit?: string; error?: string; q?: string; sort?: string; status?: string; success?: string }>;
};

function includesQuery(record: Record<string, unknown>, query: string) {
  const haystack = Object.values(record).filter((item) => typeof item !== "object").join(" ").toLocaleLowerCase("th");
  return haystack.includes(query.toLocaleLowerCase("th"));
}

function filterByStatus(record: Record<string, unknown>, status: string) {
  if (!status) return true;
  const raw = record.is_active ?? record.status;
  return status === "active" ? raw === true || raw === "ACTIVE" : raw === false || ["INACTIVE", "CLOSED"].includes(String(raw));
}

export default async function SetupModulePage({ params, searchParams }: PageProps) {
  const [{ module: rawModule }, query] = await Promise.all([params, searchParams]);
  if (!isSetupModuleKey(rawModule)) notFound();

  const context = await requireRole("ADMIN");
  const moduleConfig = setupModules[rawModule];
  const [allRecords, options] = await Promise.all([
    loadSetupRecords(rawModule, context.school.id),
    loadSetupOptions(context.school.id),
  ]);

  const search = query.q?.trim() ?? "";
  const status = query.status ?? "";
  const sort = query.sort ?? "default";
  const records = allRecords
    .filter((record) => (!search || includesQuery(record, search)) && filterByStatus(record, status))
    .sort((left, right) => {
      if (sort === "name") {
        const a = String(left.name_th ?? left.name ?? left.first_name_th ?? left.student_code ?? "");
        const b = String(right.name_th ?? right.name ?? right.first_name_th ?? right.student_code ?? "");
        return a.localeCompare(b, "th");
      }
      if (sort === "newest") return String(right.created_at).localeCompare(String(left.created_at));
      return 0;
    });
  const editRecord = query.edit ? allRecords.find((record) => record.id === query.edit) : undefined;

  return (
    <div className="page-stack setup-page">
      <nav aria-label="เส้นทาง" className="breadcrumbs">
        <Link href="/admin">ตั้งค่าข้อมูล</Link><span aria-hidden="true">/</span><span>{moduleConfig.title}</span>
      </nav>

      <section className="page-heading heading-row">
        <div>
          <p className="eyebrow">ADMIN ACADEMIC SETUP</p>
          <h1>{moduleConfig.title}</h1>
          <p>{moduleConfig.description}</p>
        </div>
        <span className="record-count">{allRecords.length} รายการ</span>
      </section>

      {query.success ? <p className="form-message form-message-success" role="status">{query.success}</p> : null}
      {query.error ? <p className="form-message form-message-error" role="alert">{query.error}</p> : null}

      <SetupForm module={moduleConfig} options={options} record={editRecord} />

      <section className="records-panel">
        <div className="panel-heading records-heading">
          <div>
            <p className="eyebrow">รายการทั้งหมด</p>
            <h2>ข้อมูล{moduleConfig.title}</h2>
          </div>
          <form className="list-controls">
            <input aria-label="ค้นหา" defaultValue={search} name="q" placeholder={moduleConfig.searchPlaceholder} type="search" />
            <select aria-label="กรองสถานะ" defaultValue={status} name="status">
              <option value="">ทุกสถานะ</option>
              <option value="active">ใช้งาน</option>
              <option value="inactive">ไม่ใช้งาน/ปิดแล้ว</option>
            </select>
            <select aria-label="เรียงลำดับ" defaultValue={sort} name="sort">
              <option value="default">ลำดับมาตรฐาน</option>
              <option value="name">เรียงตามชื่อ</option>
              <option value="newest">เพิ่มล่าสุด</option>
            </select>
            <button className="button button-secondary" type="submit">ค้นหา</button>
            {search || status || sort !== "default" ? <Link className="text-link" href={`/admin/setup/${moduleConfig.key}`}>ล้าง</Link> : null}
          </form>
        </div>
        <SetupTable module={moduleConfig} records={records} />
      </section>
    </div>
  );
}
