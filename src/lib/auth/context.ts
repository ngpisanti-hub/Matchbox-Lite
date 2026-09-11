import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type MatchboxRole = "ADMIN" | "TEACHER";

type School = {
  id: string;
  code: string;
  name_th: string;
  name_en: string | null;
};

export type UserContext = {
  id: string;
  email: string;
  displayName: string;
  school: School;
  roles: MatchboxRole[];
};

type MembershipRow = {
  role: MatchboxRole;
  schools: School | School[] | null;
};

function oneSchool(value: School | School[] | null) {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export const getUserContext = cache(async (): Promise<UserContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return null;
  }

  const [profileResult, membershipResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, first_name, last_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("school_memberships")
      .select("role, schools!inner(id, code, name_th, name_en)")
      .eq("user_id", user.id)
      .eq("is_active", true),
  ]);

  if (profileResult.error || membershipResult.error) {
    throw new Error("Unable to load the signed-in account context.");
  }

  const memberships = (membershipResult.data ?? []) as MembershipRow[];
  const school = oneSchool(memberships[0]?.schools ?? null);

  if (!school) {
    return null;
  }

  const profile = profileResult.data;
  const fullName = [profile?.first_name, profile?.last_name]
    .filter(Boolean)
    .join(" ");

  return {
    id: user.id,
    email: user.email,
    displayName: profile?.display_name || fullName || user.email,
    school,
    roles: [...new Set(memberships.map(({ role }) => role))],
  };
});

export async function requireUserContext() {
  const context = await getUserContext();

  if (!context) {
    redirect("/access-denied");
  }

  return context;
}

export async function requireRole(role: MatchboxRole) {
  const context = await requireUserContext();

  if (!context.roles.includes(role)) {
    redirect("/access-denied");
  }

  return context;
}
