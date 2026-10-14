"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { invokeAccountAdmin } from "@/lib/admin/account-admin";
import { requireRole } from "@/lib/auth/context";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function list(formData: FormData, key: string) {
  return formData.getAll(key).map(String).filter(Boolean);
}

function destination(kind: "success" | "error", message: string) {
  return `/admin/accounts?${kind}=${encodeURIComponent(message)}`;
}

function redirectToPasswordSetup() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  return siteUrl ? `${siteUrl}/auth/confirm?next=/reset-password` : undefined;
}

async function runAccountAction(payload: Record<string, unknown>) {
  const context = await requireRole("ADMIN");
  try {
    const result = await invokeAccountAdmin<{ success?: string }>({
      ...payload,
      schoolId: context.school.id,
    });
    revalidatePath("/admin/accounts");
    return { message: result.success ?? "ดำเนินการแล้ว", error: false };
  } catch (error) {
    return {
      message: error instanceof Error ? error.message : "ไม่สามารถดำเนินการได้",
      error: true,
    };
  }
}

export async function inviteAccount(formData: FormData) {
  const result = await runAccountAction({
    operation: "invite",
    email: text(formData, "email"),
    displayName: text(formData, "display_name"),
    roles: list(formData, "roles"),
    teacherIds: list(formData, "teacher_ids"),
    redirectTo: redirectToPasswordSetup(),
  });
  redirect(destination(result.error ? "error" : "success", result.message));
}

export type AccountLinkState = { success?: string; error?: string; actionLink?: string };

export async function createAccountWithLink(_previous: AccountLinkState, formData: FormData): Promise<AccountLinkState> {
  const context = await requireRole("ADMIN");
  try {
    const result = await invokeAccountAdmin<AccountLinkState>({
      operation: "invite",
      schoolId: context.school.id,
      email: text(formData, "email"),
      displayName: text(formData, "display_name"),
      roles: list(formData, "roles"),
      teacherIds: list(formData, "teacher_ids"),
      delivery: text(formData, "delivery") === "email" ? "email" : "manual-link",
      redirectTo: redirectToPasswordSetup(),
    });
    revalidatePath("/admin/accounts");
    return result;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "ไม่สามารถสร้างบัญชีได้ กรุณาลองใหม่" };
  }
}

export async function generateAccountLink(_previous: AccountLinkState, formData: FormData): Promise<AccountLinkState> {
  const context = await requireRole("ADMIN");
  try {
    const result = await invokeAccountAdmin<AccountLinkState>({
      operation: "generate-setup-link",
      schoolId: context.school.id,
      targetUserId: text(formData, "target_user_id"),
    });
    revalidatePath("/admin/accounts");
    return result;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "ไม่สามารถสร้างลิงก์ได้ กรุณาลองใหม่" };
  }
}

export async function updateAccount(formData: FormData) {
  const result = await runAccountAction({
    operation: "update",
    targetUserId: text(formData, "target_user_id"),
    email: text(formData, "email"),
    displayName: text(formData, "display_name"),
    roles: list(formData, "roles"),
    teacherIds: list(formData, "teacher_ids"),
  });
  redirect(destination(result.error ? "error" : "success", result.message));
}

export async function setAccountEnabled(formData: FormData) {
  const result = await runAccountAction({
    operation: "set-enabled",
    targetUserId: text(formData, "target_user_id"),
    enabled: text(formData, "enabled") === "true",
  });
  redirect(destination(result.error ? "error" : "success", result.message));
}

export async function sendAccountEmail(formData: FormData) {
  const operation = text(formData, "operation");
  const result = await runAccountAction({
    operation,
    targetUserId: text(formData, "target_user_id"),
    redirectTo: redirectToPasswordSetup(),
  });
  redirect(destination(result.error ? "error" : "success", result.message));
}
