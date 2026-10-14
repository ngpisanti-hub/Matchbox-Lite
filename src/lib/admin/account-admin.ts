import { getSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type AccountRole = "ADMIN" | "TEACHER";
export type AccountStatus = "ACTIVE" | "INVITED" | "DISABLED";

export type ManagedAccount = {
  id: string;
  email: string;
  displayName: string;
  roles: AccountRole[];
  activeRoles: AccountRole[];
  teacherIds: string[];
  status: AccountStatus;
  invitedAt: string | null;
  confirmedAt: string | null;
  lastSignInAt: string | null;
};

export type AccountTeacher = {
  id: string;
  teacher_code: string;
  title_th: string | null;
  first_name_th: string;
  last_name_th: string;
  display_name: string | null;
  profile_id: string | null;
  is_active: boolean;
};

export type AccountEvent = {
  id: number;
  action: string;
  target_user_id: string | null;
  target_email: string | null;
  created_at: string;
  details?: { delivery?: string };
};

export type AccountAdminData = {
  accounts: ManagedAccount[];
  teachers: AccountTeacher[];
  events: AccountEvent[];
};

type AccountAdminResponse = {
  success?: string;
  error?: string;
};

export async function invokeAccountAdmin<T = AccountAdminResponse>(payload: Record<string, unknown>) {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง");
  }

  const { url, publishableKey } = getSupabaseConfig();
  const response = await fetch(`${url}/functions/v1/account-admin`, {
    method: "POST",
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const result = (await response.json().catch(() => ({}))) as T & AccountAdminResponse;
  if (!response.ok || result.error) {
    throw new Error(result.error || "ไม่สามารถติดต่อระบบจัดการบัญชีได้");
  }

  return result;
}
