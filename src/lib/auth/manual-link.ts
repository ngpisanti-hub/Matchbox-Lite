import type { SupabaseClient } from "@supabase/supabase-js";

export type SetupToken = { hash: string; type: "invite" | "recovery" };

export function readSetupToken(hash: string): SetupToken | null {
  const values = new URLSearchParams(hash.replace(/^#/, ""));
  const tokenHash = values.get("token_hash");
  const type = values.get("type");
  return tokenHash && (type === "invite" || type === "recovery") ? { hash: tokenHash, type } : null;
}

export async function redeemSetupToken(token: SetupToken | null, auth: Pick<SupabaseClient["auth"], "verifyOtp" | "getUser">) {
  if (!token) return false;
  try {
    const { error } = await auth.verifyOtp({ token_hash: token.hash, type: token.type });
    if (error) return false;
    const { data, error: userError } = await auth.getUser();
    return !userError && Boolean(data.user);
  } catch {
    return false;
  }
}
