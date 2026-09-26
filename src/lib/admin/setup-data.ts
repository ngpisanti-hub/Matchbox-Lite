import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { SetupModuleKey, SetupOption } from "@/lib/admin/setup-config";

export type SetupRecord = Record<string, string | number | boolean | null> & {
  id: string;
};

export type SetupCounts = Record<SetupModuleKey, number>;

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

export async function loadSetupRecords(moduleKey: SetupModuleKey, schoolId: string) {
  const supabase = await createClient();

  if (moduleKey === "academic-years") {
    const { data, error } = await supabase.from("academic_years").select("*").eq("school_id", schoolId).order("start_date", { ascending: false });
    throwIfError(error);
    return (data ?? []) as SetupRecord[];
  }

  if (moduleKey === "terms") {
    const { data, error } = await supabase.from("terms").select("*, academic_years(name)").eq("school_id", schoolId).order("start_date", { ascending: false });
    throwIfError(error);
    return (data ?? []).map((row) => ({
      ...row,
      academic_year: Array.isArray(row.academic_years) ? row.academic_years[0]?.name : row.academic_years?.name,
      academic_years: null,
    })) as SetupRecord[];
  }

  if (moduleKey === "grade-levels") {
    const { data, error } = await supabase.from("grade_levels").select("*").eq("school_id", schoolId).order("sort_order");
    throwIfError(error);
    return (data ?? []) as SetupRecord[];
  }

  if (moduleKey === "sections") {
    const { data, error } = await supabase.from("sections").select("*, academic_years(name), grade_levels(name_th)").eq("school_id", schoolId).order("code");
    throwIfError(error);
    return (data ?? []).map((row) => ({
      ...row,
      academic_year: Array.isArray(row.academic_years) ? row.academic_years[0]?.name : row.academic_years?.name,
      grade_level: Array.isArray(row.grade_levels) ? row.grade_levels[0]?.name_th : row.grade_levels?.name_th,
      academic_years: null,
      grade_levels: null,
    })) as SetupRecord[];
  }

  if (moduleKey === "subjects") {
    const { data, error } = await supabase.from("subjects").select("*").eq("school_id", schoolId).order("subject_code");
    throwIfError(error);
    return (data ?? []) as SetupRecord[];
  }

  if (moduleKey === "teachers") {
    const { data, error } = await supabase.from("teachers").select("*").eq("school_id", schoolId).order("teacher_code");
    throwIfError(error);
    const teachers = data ?? [];
    const profileIds = teachers.flatMap((teacher) => teacher.profile_id ? [teacher.profile_id] : []);
    const membershipByProfile = new Map<string, boolean>();

    if (profileIds.length) {
      const { data: memberships, error: membershipError } = await supabase
        .from("school_memberships")
        .select("user_id, is_active")
        .eq("school_id", schoolId)
        .eq("role", "TEACHER")
        .in("user_id", profileIds);
      throwIfError(membershipError);
      for (const membership of memberships ?? []) {
        membershipByProfile.set(membership.user_id, membership.is_active);
      }
    }

    return teachers.map((teacher) => {
      const membership = teacher.profile_id ? membershipByProfile.get(teacher.profile_id) : undefined;
      const accountStatus = !teacher.profile_id
        ? "NO_ACCOUNT"
        : membership === undefined
          ? "INVITED"
          : membership
            ? "ACTIVE"
            : "DISABLED";
      return {
        ...teacher,
        full_name: [teacher.title_th, teacher.first_name_th, teacher.last_name_th].filter(Boolean).join(" "),
        account_status: accountStatus,
      } as SetupRecord;
    });
  }

  const { data, error } = await supabase.from("students").select("*").eq("school_id", schoolId).order("student_code");
  throwIfError(error);
  return (data ?? []).map((student) => ({
    ...student,
    full_name: [student.title_th, student.first_name_th, student.last_name_th].filter(Boolean).join(" "),
  })) as SetupRecord[];
}

export async function loadSetupOptions(schoolId: string) {
  const supabase = await createClient();
  const [yearsResult, gradesResult] = await Promise.all([
    supabase.from("academic_years").select("id, name").eq("school_id", schoolId).order("start_date", { ascending: false }),
    supabase.from("grade_levels").select("id, code, name_th").eq("school_id", schoolId).order("sort_order"),
  ]);
  throwIfError(yearsResult.error);
  throwIfError(gradesResult.error);

  return {
    "academic-years": (yearsResult.data ?? []).map(({ id, name }) => ({ value: id, label: name })) satisfies SetupOption[],
    "grade-levels": (gradesResult.data ?? []).map(({ id, code, name_th }) => ({ value: id, label: `${code} — ${name_th}` })) satisfies SetupOption[],
  };
}

export async function loadSetupCounts(schoolId: string): Promise<SetupCounts> {
  const supabase = await createClient();
  const tables = [
    ["academic-years", "academic_years"],
    ["terms", "terms"],
    ["grade-levels", "grade_levels"],
    ["sections", "sections"],
    ["subjects", "subjects"],
    ["teachers", "teachers"],
    ["students", "students"],
  ] as const;

  const results = await Promise.all(tables.map(async ([key, table]) => {
    const { count, error } = await supabase.from(table).select("id", { count: "exact", head: true }).eq("school_id", schoolId);
    throwIfError(error);
    return [key, count ?? 0] as const;
  }));

  return Object.fromEntries(results) as SetupCounts;
}
