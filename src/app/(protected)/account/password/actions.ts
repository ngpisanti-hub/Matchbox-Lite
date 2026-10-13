"use server";

import { redirect } from "next/navigation";

import { requireUserContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";

export type ChangePasswordState = { error?: string };

export async function changePassword(
  _previousState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const currentPassword = String(formData.get("current_password") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (!currentPassword) return { error: "กรุณากรอกรหัสผ่านปัจจุบัน" };
  if (password.length < 8) return { error: "รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร" };
  if (password !== confirmation) return { error: "รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน" };
  if (password === currentPassword) return { error: "รหัสผ่านใหม่ต้องไม่เหมือนรหัสผ่านปัจจุบัน" };

  const context = await requireUserContext();
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: context.email,
    password: currentPassword,
  });
  if (signInError) return { error: "รหัสผ่านปัจจุบันไม่ถูกต้อง" };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "ไม่สามารถเปลี่ยนรหัสผ่านได้ กรุณาลองอีกครั้ง" };

  await supabase.auth.signOut();
  redirect("/login?password=updated");
}
