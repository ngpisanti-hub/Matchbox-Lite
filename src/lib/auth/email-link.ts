import type { SupabaseClient } from "@supabase/supabase-js";

type EmailLinkDependencies = {
  clearUrl: () => void;
  createAuth: () => Pick<SupabaseClient["auth"], "setSession" | "getUser">;
};

const invalidLink = "/login?error=invalid-link";

export async function completeEmailLink(url: URL, dependencies: EmailLinkDependencies) {
  const fragment = new URLSearchParams(url.hash.slice(1));
  const accessToken = fragment.get("access_token");
  const refreshToken = fragment.get("refresh_token");
  const type = fragment.get("type");
  const next = url.searchParams.get("next");

  // Remove credentials before creating a client (which can auto-detect URL
  // sessions), displaying errors, or navigating to any other page.
  dependencies.clearUrl();
  if (fragment.has("error") || fragment.has("error_code") || !accessToken || !refreshToken) {
    return invalidLink;
  }

  try {
    const auth = dependencies.createAuth();
    const { error } = await auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    if (error) return invalidLink;

    const { data, error: userError } = await auth.getUser();
    if (userError || !data.user) return invalidLink;

    // Email callbacks only need these destinations; never trust a supplied URL.
    return type === "invite" || type === "recovery" || next === "/reset-password"
      ? "/reset-password"
      : "/dashboard";
  } catch {
    return invalidLink;
  }
}
