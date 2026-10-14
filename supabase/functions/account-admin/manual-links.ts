/* eslint-disable @typescript-eslint/no-explicit-any */
export async function generatePasswordSetupLink(
  admin: any,
  email: string,
  type: "invite" | "recovery",
  expectedUserId?: string,
  displayName?: string,
) {
  const { data, error } = await admin.auth.admin.generateLink({
    type,
    email,
    options: {
      redirectTo: "https://matchbox-lite.vercel.app/auth/confirm?next=/reset-password",
      ...(displayName ? { data: { display_name: displayName } } : {}),
    },
  });
  if (error) throw new Error("ไม่สามารถสร้างลิงก์ได้ กรุณาลองใหม่หรือตรวจสอบบัญชี");
  const hash = data?.properties?.hashed_token;
  if (!data?.user?.id || typeof hash !== "string" || !hash || (expectedUserId && data.user.id !== expectedUserId)) {
    throw new Error("ไม่สามารถยืนยันบัญชีสำหรับลิงก์นี้ได้");
  }
  // Fragments never reach HTTP logs. The landing page waits for a human click,
  // so chat link previews cannot consume a setup or recovery token.
  const url = new URL("https://matchbox-lite.vercel.app/auth/setup");
  url.hash = new URLSearchParams({ token_hash: hash, type }).toString();
  return { user: data.user, actionLink: url.toString() };
}
