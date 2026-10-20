import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUserContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { loadOfferingDetail } from "@/lib/academic/operations-data";
import type { ResultsWorkspace } from "@/lib/academic/results";
import { ResultsTable } from "./results-table";
export default async function ResultsPage({
  params,
}: {
  params: Promise<{ offeringId: string }>;
}) {
  const context = await requireUserContext();
  const { offeringId } = await params;
  const client = await createClient();
  const [detail, result] = await Promise.all([
    loadOfferingDetail(offeringId, context.school.id),
    client.rpc("review_course_results", { p_course_offering_id: offeringId }),
  ]);
  if (!detail) notFound();
  if (result.error)
    throw new Error(
      "โหลดผลการเรียนไม่สำเร็จ กรุณาตรวจสอบสิทธิ์และข้อมูลรายวิชา",
    );
  const workspace = result.data as unknown as ResultsWorkspace;
  return (
    <div className="page-stack">
      <nav className="breadcrumbs">
        <Link href={`/classes/${offeringId}/scores`}>สมุดคะแนน</Link>
        <span>/</span>
        <span>ตรวจผลการเรียน</span>
      </nav>
      <section className="page-heading heading-row">
        <div>
          <h1>ตรวจผลการเรียน · {detail.offering.sectionName}</h1>
          <p>
            {detail.offering.subjectCode} {detail.offering.subjectName} ·{" "}
            {detail.offering.academicYear} {detail.offering.termName}
          </p>
        </div>
        <Link
          className="button button-secondary"
          href={`/classes/${offeringId}/scores`}
        >
          กลับไปกรอกคะแนน
        </Link>
      </section>
      <ResultsTable workspace={workspace} />
    </div>
  );
}
