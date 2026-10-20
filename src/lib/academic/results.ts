export type GradingPolicy = {
  id: string;
  version: number;
  rounding_enabled: boolean;
  decimal_places: number;
  rounding_mode: "ROUND_HALF_UP";
};
export type CategoryResult = {
  id: string;
  name: string;
  weight: number;
  earned: string;
  applicable_max: string;
  unresolved: number;
  assignment_count: number;
};
export type ResultRow = {
  enrollment_id: string;
  course_enrollment_id: string | null;
  student_name: string;
  student_code: string;
  enrollment_number: number | null;
  raw_score: string | null;
  exact_numerator?: string;
  exact_denominator?: string;
  final_score: string | null;
  grade_value: number | null;
  special_result: "R" | "MS" | null;
  unresolved_count: number | null;
  ready: boolean;
  status: "READY" | "PROVISIONAL" | "BLOCKED" | "NO_RESULTS" | "HISTORICAL";
  issues: string[];
  categories: CategoryResult[];
  policy?: GradingPolicy | null;
};
export type ResultsWorkspace = {
  offering_id: string;
  academic_year_id?: string;
  gradebook_status: string;
  policy?: GradingPolicy;
  weight_total?: number;
  issues?: string[];
  rows: ResultRow[];
  frozen: boolean;
};
export type PolicyPreview = {
  academic_year_id: string;
  current_policy: GradingPolicy;
  rounding_enabled: boolean;
  decimal_places: number;
  used_courses: number;
  preserved_courses: number;
  fingerprint: string;
  changes: {
    offering_id: string;
    student_name: string;
    student_code: string;
    before_score: string | null;
    after_score: string | null;
    before_grade: number | null;
    after_grade: number | null;
    status: string;
  }[];
};
export const resultIssueLabels: Record<string, string> = {
  WEIGHTS_TOTAL: "น้ำหนักหมวดต้องรวม 100%",
  NO_ASSESSMENTS: "ยังไม่มีงานวัดผลที่เปิดใช้",
  NO_CATEGORIES: "ยังไม่มีหมวดคะแนน",
  EMPTY_CATEGORY: "มีหมวดที่ให้น้ำหนักแต่ยังไม่มีงานวัดผล",
  ALL_EXEMPT_CATEGORY: "ยกเว้นทั้งหมวด ต้องแก้ไขการยกเว้นหรือหมวดให้ชัดเจน",
  UNRESOLVED: "ยังมีช่องไม่ให้คะแนน / ไม่ส่ง / ขาด / รอแก้ไข",
};
export function displayScore(score: string | null | undefined) {
  if (score == null) return "—";
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 6 }).format(
    Number(score),
  );
}
export function displayGrade(
  row: Pick<ResultRow, "special_result" | "grade_value">,
) {
  return row.special_result === "R"
    ? "ร"
    : row.special_result === "MS"
      ? "มส"
      : row.grade_value == null
        ? "—"
        : String(row.grade_value);
}
