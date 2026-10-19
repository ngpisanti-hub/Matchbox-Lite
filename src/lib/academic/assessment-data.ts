import "server-only";

import { createClient } from "@/lib/supabase/server";

export type AssessmentCategoryRecord = {
  id: string;
  name: string;
  weightPercent: number;
  sortOrder: number;
  isActive: boolean;
  assessmentCount: number;
};

export type AssessmentRecord = {
  id: string;
  categoryId: string;
  categoryName: string;
  title: string;
  maxScore: number;
  assessmentDate: string | null;
  sortOrder: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
};

function one<T>(value: T | T[] | null) {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function loadAssessmentSetup(courseOfferingId: string, schoolId: string) {
  const supabase = await createClient();
  const [categoriesResult, assessmentsResult, gradebookResult] = await Promise.all([
    supabase
      .from("assessment_categories")
      .select("id, name, weight_percent, sort_order, is_active")
      .eq("school_id", schoolId)
      .eq("course_offering_id", courseOfferingId)
      .order("sort_order")
      .order("name"),
    supabase
      .from("assessments")
      .select("id, category_id, title, max_score, assessment_date, sort_order, status, assessment_categories!inner(name)")
      .eq("school_id", schoolId)
      .eq("course_offering_id", courseOfferingId)
      .order("sort_order")
      .order("assessment_date"),
    supabase
      .from("gradebooks")
      .select("status")
      .eq("school_id", schoolId)
      .eq("course_offering_id", courseOfferingId)
      .maybeSingle(),
  ]);

  if (categoriesResult.error) throw new Error(categoriesResult.error.message);
  if (assessmentsResult.error) throw new Error(assessmentsResult.error.message);
  if (gradebookResult.error) throw new Error(gradebookResult.error.message);

  const rawAssessments = (assessmentsResult.data ?? []) as unknown as Array<{
    id: string;
    category_id: string;
    title: string;
    max_score: number;
    assessment_date: string | null;
    sort_order: number;
    status: "DRAFT" | "ACTIVE" | "ARCHIVED";
    assessment_categories: { name: string } | { name: string }[] | null;
  }>;
  const counts = new Map<string, number>();
  const assessments = rawAssessments.map((item) => {
    counts.set(item.category_id, (counts.get(item.category_id) ?? 0) + 1);
    return {
      id: item.id,
      categoryId: item.category_id,
      categoryName: one(item.assessment_categories)?.name ?? "—",
      title: item.title,
      maxScore: Number(item.max_score),
      assessmentDate: item.assessment_date,
      sortOrder: item.sort_order,
      status: item.status,
    } satisfies AssessmentRecord;
  });

  const categories = (categoriesResult.data ?? []).map((item) => ({
    id: item.id,
    name: item.name,
    weightPercent: Number(item.weight_percent),
    sortOrder: item.sort_order,
    isActive: item.is_active,
    assessmentCount: counts.get(item.id) ?? 0,
  } satisfies AssessmentCategoryRecord));

  const activeCategories = categories.filter((item) => item.isActive);
  const totalWeight =
    Math.round(
      activeCategories.reduce((sum, item) => sum + item.weightPercent, 0) * 100,
    ) / 100;
  const activeAssessments = assessments.filter((item) => item.status === "ACTIVE").length;
  const editable = ["DRAFT", "CORRECTION_REQUESTED"].includes(gradebookResult.data?.status ?? "");

  return {
    categories,
    assessments,
    totalWeight,
    activeAssessments,
    gradebookStatus: gradebookResult.data?.status ?? "DRAFT",
    editable,
    ready: activeCategories.length > 0 && totalWeight === 100 && activeAssessments > 0,
  };
}
