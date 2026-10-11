import "server-only";

import { createClient } from "@/lib/supabase/server";

type Relation<T> = T | T[] | null;

export type ScoreStatus = "SCORED" | "MISSING" | "ABSENT" | "EXEMPT" | "INCOMPLETE";

export type ScoreAssessment = {
  id: string;
  title: string;
  maxScore: number;
  categoryName: string;
};

export type SavedScore = {
  enrollmentId: string;
  assessmentId: string;
  status: ScoreStatus;
  score: number | null;
};

function one<T>(value: Relation<T>) {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function loadScoreEntryWorkspace(courseOfferingId: string, schoolId: string) {
  const supabase = await createClient();
  const [assessmentsResult, gradebookResult, scoresResult] = await Promise.all([
    supabase
      .from("assessments")
      .select("id, title, max_score, sort_order, assessment_categories!inner(name)")
      .eq("school_id", schoolId)
      .eq("course_offering_id", courseOfferingId)
      .eq("status", "ACTIVE")
      .order("sort_order")
      .order("assessment_date"),
    supabase
      .from("gradebooks")
      .select("status")
      .eq("school_id", schoolId)
      .eq("course_offering_id", courseOfferingId)
      .maybeSingle(),
    supabase
      .from("student_scores")
      .select("assessment_id, score, score_status, course_enrollments!inner(enrollment_id)")
      .eq("school_id", schoolId)
      .eq("course_offering_id", courseOfferingId),
  ]);

  for (const result of [assessmentsResult, gradebookResult, scoresResult]) {
    if (result.error) throw new Error(result.error.message);
  }

  const assessments = ((assessmentsResult.data ?? []) as unknown as Array<{
    id: string;
    title: string;
    max_score: number;
    assessment_categories: Relation<{ name: string }>;
  }>).map((item) => ({
    id: item.id,
    title: item.title,
    maxScore: Number(item.max_score),
    categoryName: one(item.assessment_categories)?.name ?? "—",
  } satisfies ScoreAssessment));

  const scores = ((scoresResult.data ?? []) as unknown as Array<{
    assessment_id: string;
    score: number | null;
    score_status: ScoreStatus;
    course_enrollments: Relation<{ enrollment_id: string }>;
  }>).flatMap((item) => {
    const enrollment = one(item.course_enrollments);
    return enrollment ? [{
      enrollmentId: enrollment.enrollment_id,
      assessmentId: item.assessment_id,
      status: item.score_status,
      score: item.score === null ? null : Number(item.score),
    } satisfies SavedScore] : [];
  });

  const gradebookStatus = gradebookResult.data?.status ?? "DRAFT";
  return {
    assessments,
    scores,
    gradebookStatus,
    editable: ["DRAFT", "CORRECTION_REQUESTED"].includes(gradebookStatus),
  };
}
