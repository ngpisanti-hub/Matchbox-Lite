/* eslint-disable @typescript-eslint/no-explicit-any, import/no-anonymous-default-export */
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { generatePasswordSetupLink } from "./manual-links.ts";

type Role = "ADMIN" | "TEACHER";

type RequestBody = {
  operation?: string;
  schoolId?: string;
  targetUserId?: string;
  email?: string;
  displayName?: string;
  roles?: string[];
  teacherIds?: string[];
  enabled?: boolean;
  redirectTo?: string;
  delivery?: string;
};

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function normalizeEmail(value: unknown) {
  return String(value ?? "").trim().toLowerCase();
}

function validateConfiguration(body: RequestBody) {
  const displayName = String(body.displayName ?? "").trim();
  const roles = [...new Set(body.roles ?? [])] as Role[];
  const teacherIds = [...new Set(body.teacherIds ?? [])];

  if (!displayName) throw new Error("กรุณากรอกชื่อที่แสดง");
  if (!roles.length || roles.some((role) => !["ADMIN", "TEACHER"].includes(role))) {
    throw new Error("กรุณาเลือกบทบาทอย่างน้อยหนึ่งบทบาท");
  }
  if (roles.includes("TEACHER") && !teacherIds.length) {
    throw new Error("บัญชีครูต้องเชื่อมกับข้อมูลครูอย่างน้อยหนึ่งรายการ");
  }
  if (!roles.includes("TEACHER") && teacherIds.length) {
    throw new Error("ต้องเลือกบทบาทครูก่อนเชื่อมข้อมูลครู");
  }

  return { displayName, roles, teacherIds };
}

function safeRedirect(value: unknown) {
  const fallback = "https://matchbox-lite.vercel.app/auth/confirm?next=/reset-password";
  try {
    const url = new URL(String(value ?? fallback));
    const isProduction = url.origin === "https://matchbox-lite.vercel.app";
    const isLocal = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
    if (!isProduction && !isLocal) return fallback;
    return url.toString();
  } catch {
    return fallback;
  }
}

async function listAllUsers(admin: any) {
  const users: any[] = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 1000) return users;
  }
}

async function findUserByEmail(admin: any, email: string) {
  const users = await listAllUsers(admin);
  return users.find((user) => normalizeEmail(user.email) === email) ?? null;
}

function isBanned(user: any) {
  return Boolean(user?.banned_until && new Date(user.banned_until).getTime() > Date.now());
}

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

    try {
      const body = (await req.json()) as RequestBody;
      const operation = String(body.operation ?? "");
      const schoolId = String(body.schoolId ?? "");
      const actorUserId = String(ctx.userClaims?.sub ?? ctx.userClaims?.id ?? "");

      if (!schoolId || !actorUserId) return json({ error: "ข้อมูลคำขอไม่ครบถ้วน" }, 400);

      const { data: adminMembership, error: adminError } = await ctx.supabase
        .from("school_memberships")
        .select("school_id")
        .eq("school_id", schoolId)
        .eq("user_id", actorUserId)
        .eq("role", "ADMIN")
        .eq("is_active", true)
        .maybeSingle();

      if (adminError || !adminMembership) return json({ error: "ไม่มีสิทธิ์จัดการบัญชีผู้ใช้" }, 403);

      if (operation === "list") {
        const [membershipsResult, profilesResult, teachersResult, eventsResult, authUsers] = await Promise.all([
          ctx.supabaseAdmin.from("school_memberships").select("user_id, role, is_active").eq("school_id", schoolId),
          ctx.supabaseAdmin.from("profiles").select("id, display_name"),
          ctx.supabaseAdmin
            .from("teachers")
            .select("id, teacher_code, title_th, first_name_th, last_name_th, display_name, profile_id, is_active")
            .eq("school_id", schoolId)
            .order("teacher_code"),
          ctx.supabaseAdmin
            .from("account_admin_events")
            .select("id, action, target_user_id, target_email, created_at, details")
            .eq("school_id", schoolId)
            .order("created_at", { ascending: false })
            .limit(20),
          listAllUsers(ctx.supabaseAdmin),
        ]);

        const databaseError = membershipsResult.error || profilesResult.error || teachersResult.error || eventsResult.error;
        if (databaseError) throw databaseError;

        const memberships = membershipsResult.data ?? [];
        const memberIds = [...new Set(memberships.map((row: any) => row.user_id))];
        const profiles = new Map((profilesResult.data ?? []).map((row: any) => [row.id, row]));
        const users = new Map(authUsers.map((user: any) => [user.id, user]));
        const teachers = teachersResult.data ?? [];

        const accounts = memberIds.map((userId) => {
          const accountMemberships = memberships.filter((row: any) => row.user_id === userId);
          const user: any = users.get(userId);
          const active = accountMemberships.some((row: any) => row.is_active) && !isBanned(user);
          return {
            id: userId,
            email: user?.email ?? "",
            displayName: (profiles.get(userId) as any)?.display_name ?? user?.email ?? "",
            roles: accountMemberships.map((row: any) => row.role),
            activeRoles: accountMemberships.filter((row: any) => row.is_active).map((row: any) => row.role),
            teacherIds: teachers.filter((teacher: any) => teacher.profile_id === userId).map((teacher: any) => teacher.id),
            status: !active ? "DISABLED" : !user?.email_confirmed_at ? "INVITED" : "ACTIVE",
            invitedAt: user?.invited_at ?? null,
            confirmedAt: user?.email_confirmed_at ?? null,
            lastSignInAt: user?.last_sign_in_at ?? null,
          };
        });

        return json({ accounts, teachers, events: eventsResult.data ?? [] });
      }

      if (operation === "invite") {
        const email = normalizeEmail(body.email);
        const config = validateConfiguration(body);
        if (!email || !email.includes("@")) throw new Error("กรุณากรอกอีเมลให้ถูกต้อง");

        let user = await findUserByEmail(ctx.supabaseAdmin, email);
        const existingUser = Boolean(user);
        const manualDelivery = body.delivery === "manual-link";
        let actionLink: string | undefined;

        if (user) {
          const { data: existingMemberships, error } = await ctx.supabaseAdmin
            .from("school_memberships")
            .select("role")
            .eq("school_id", schoolId)
            .eq("user_id", user.id);
          if (error) throw error;
          if (existingMemberships?.length) throw new Error("อีเมลนี้มีบัญชีในโรงเรียนแล้ว");
        } else {
          if (manualDelivery) {
            const generated = await generatePasswordSetupLink(ctx.supabaseAdmin, email, "invite", undefined, config.displayName);
            user = generated.user;
            actionLink = generated.actionLink;
          } else {
            const { data, error } = await ctx.supabaseAdmin.auth.admin.inviteUserByEmail(email, {
              data: { display_name: config.displayName },
              redirectTo: safeRedirect(body.redirectTo),
            });
            if (error || !data.user) throw error ?? new Error("ไม่สามารถสร้างคำเชิญได้");
            user = data.user;
          }
        }

        const { error: applyError } = await ctx.supabaseAdmin.rpc("apply_account_configuration", {
          p_school_id: schoolId,
          p_target_user_id: user.id,
          p_roles: config.roles,
          p_teacher_ids: config.teacherIds,
          p_is_active: true,
          p_display_name: config.displayName,
          p_actor_user_id: actorUserId,
          p_action: existingUser ? "LINK_EXISTING" : "INVITE",
          p_target_email: email,
          p_details: { roles: config.roles, teacher_ids: config.teacherIds, delivery: manualDelivery ? "manual-link" : "email" },
        });

        if (applyError) {
          if (!existingUser) await ctx.supabaseAdmin.auth.admin.deleteUser(user.id);
          throw applyError;
        }

        // Existing identities are linked without changing their password. Pending
        // accounts can generate a fresh setup link from their account card.
        return json({
          success: existingUser ? "เชื่อมบัญชีเดิมแล้ว" : manualDelivery ? "สร้างบัญชีแล้ว คัดลอกลิงก์ให้เจ้าของบัญชี" : "สร้างบัญชีและส่งคำเชิญแล้ว",
          ...(actionLink ? { actionLink } : {}),
        });
      }

      const targetUserId = String(body.targetUserId ?? "");
      if (!targetUserId) throw new Error("ไม่พบบัญชีที่ต้องการจัดการ");

      const { data: currentMemberships, error: membershipError } = await ctx.supabaseAdmin
        .from("school_memberships")
        .select("role, is_active")
        .eq("school_id", schoolId)
        .eq("user_id", targetUserId);
      if (membershipError) throw membershipError;
      if (!currentMemberships?.length) return json({ error: "ไม่พบบัญชีในโรงเรียนนี้" }, 404);

      const { data: authData, error: authLookupError } = await ctx.supabaseAdmin.auth.admin.getUserById(targetUserId);
      if (authLookupError || !authData.user) throw authLookupError ?? new Error("ไม่พบบัญชี Auth");
      const authUser = authData.user;

      if (operation === "generate-setup-link") {
        if (isBanned(authUser) || !currentMemberships.some((row: any) => row.is_active)) {
          throw new Error("บัญชีปิดใช้งานอยู่ กรุณาเปิดใช้งานก่อนสร้างลิงก์");
        }
        const email = normalizeEmail(authUser.email);
        if (!email) throw new Error("บัญชีนี้ไม่มีอีเมล");
        const type = authUser.email_confirmed_at ? "recovery" : "invite";
        const generated = await generatePasswordSetupLink(ctx.supabaseAdmin, email, type, targetUserId);
        const { error: eventError } = await ctx.supabaseAdmin.from("account_admin_events").insert({
          school_id: schoolId,
          actor_user_id: actorUserId,
          target_user_id: targetUserId,
          action: type === "invite" ? "RESEND_INVITE" : "SEND_PASSWORD_RESET",
          target_email: email,
          details: { delivery: "manual-link" },
        });
        if (eventError) throw new Error("ไม่สามารถบันทึกประวัติสร้างลิงก์ได้ กรุณาลองใหม่");
        return json({ success: "สร้างลิงก์แล้ว คัดลอกให้เจ้าของบัญชี", actionLink: generated.actionLink });
      }

      if (operation === "update") {
        const email = normalizeEmail(body.email);
        const config = validateConfiguration(body);
        if (!email || !email.includes("@")) throw new Error("กรุณากรอกอีเมลให้ถูกต้อง");

        const oldEmail = normalizeEmail(authUser.email);
        const authChanges: Record<string, unknown> = {
          user_metadata: { ...authUser.user_metadata, display_name: config.displayName },
        };
        if (email !== oldEmail) {
          const duplicate = await findUserByEmail(ctx.supabaseAdmin, email);
          if (duplicate && duplicate.id !== targetUserId) throw new Error("อีเมลนี้ถูกใช้งานแล้ว");
          authChanges.email = email;
          authChanges.email_confirm = true;
        }

        const { error: authUpdateError } = await ctx.supabaseAdmin.auth.admin.updateUserById(targetUserId, authChanges);
        if (authUpdateError) throw authUpdateError;

        const isActive = currentMemberships.some((row: any) => row.is_active) && !isBanned(authUser);
        const { error: applyError } = await ctx.supabaseAdmin.rpc("apply_account_configuration", {
          p_school_id: schoolId,
          p_target_user_id: targetUserId,
          p_roles: config.roles,
          p_teacher_ids: config.teacherIds,
          p_is_active: isActive,
          p_display_name: config.displayName,
          p_actor_user_id: actorUserId,
          p_action: "UPDATE",
          p_target_email: email,
          p_details: { roles: config.roles, teacher_ids: config.teacherIds, email_changed: email !== oldEmail },
        });

        if (applyError) {
          await ctx.supabaseAdmin.auth.admin.updateUserById(targetUserId, {
            email: oldEmail || undefined,
            email_confirm: Boolean(oldEmail),
            user_metadata: authUser.user_metadata,
          });
          throw applyError;
        }
        return json({ success: "บันทึกการแก้ไขบัญชีแล้ว" });
      }

      if (operation === "set-enabled") {
        const enabled = body.enabled === true;
        const roles = currentMemberships.map((row: any) => row.role) as Role[];
        const [teachersResult, profileResult] = await Promise.all([
          ctx.supabaseAdmin
            .from("teachers")
            .select("id")
            .eq("school_id", schoolId)
            .eq("profile_id", targetUserId),
          ctx.supabaseAdmin.from("profiles").select("display_name").eq("id", targetUserId).single(),
        ]);
        if (teachersResult.error || profileResult.error) throw teachersResult.error || profileResult.error;

        const banDuration = enabled ? "none" : "876000h";
        const previousBanDuration = isBanned(authUser) ? "876000h" : "none";
        const { error: banError } = await ctx.supabaseAdmin.auth.admin.updateUserById(targetUserId, {
          ban_duration: banDuration,
        });
        if (banError) throw banError;

        const { error: applyError } = await ctx.supabaseAdmin.rpc("apply_account_configuration", {
          p_school_id: schoolId,
          p_target_user_id: targetUserId,
          p_roles: roles,
          p_teacher_ids: roles.includes("TEACHER") ? (teachersResult.data ?? []).map((row: any) => row.id) : [],
          p_is_active: enabled,
          p_display_name: String(profileResult.data.display_name || authUser.email || ""),
          p_actor_user_id: actorUserId,
          p_action: enabled ? "ENABLE" : "DISABLE",
          p_target_email: authUser.email ?? null,
          p_details: {},
        });

        if (applyError) {
          await ctx.supabaseAdmin.auth.admin.updateUserById(targetUserId, { ban_duration: previousBanDuration });
          throw applyError;
        }
        return json({ success: enabled ? "เปิดใช้งานบัญชีแล้ว" : "ปิดใช้งานบัญชีแล้ว" });
      }

      if (operation === "send-password-reset" || operation === "resend-invite") {
        const email = normalizeEmail(authUser.email);
        if (!email) throw new Error("บัญชีนี้ไม่มีอีเมล");
        const redirectTo = safeRedirect(body.redirectTo);
        if (operation === "resend-invite" && authUser.email_confirmed_at) {
          throw new Error("บัญชีนี้ยืนยันอีเมลแล้ว กรุณาใช้ส่งลิงก์รีเซ็ตรหัสผ่าน");
        }
        const result = operation === "resend-invite"
          ? await ctx.supabaseAdmin.auth.admin.inviteUserByEmail(email, { redirectTo })
          : await ctx.supabaseAdmin.auth.resetPasswordForEmail(email, { redirectTo });
        if (result.error) throw result.error;

        const { error: eventError } = await ctx.supabaseAdmin.from("account_admin_events").insert({
          school_id: schoolId,
          actor_user_id: actorUserId,
          target_user_id: targetUserId,
          action: operation === "resend-invite" ? "RESEND_INVITE" : "SEND_PASSWORD_RESET",
          target_email: email,
          details: {},
        });
        if (eventError) throw eventError;

        return json({ success: operation === "resend-invite" ? "ส่งคำเชิญอีกครั้งแล้ว" : "ส่งอีเมลรีเซ็ตรหัสผ่านแล้ว" });
      }

      return json({ error: "ไม่รองรับคำสั่งนี้" }, 400);
    } catch (error) {
      const message = error instanceof Error ? error.message : "ไม่สามารถดำเนินการได้";
      console.error("account-admin", message);
      const safeMessage = message.includes("last active Admin") || message.includes("retain at least one active Admin")
        ? "โรงเรียนต้องมีผู้ดูแลระบบที่เปิดใช้งานอย่างน้อยหนึ่งบัญชี"
        : message.includes("linked to another account")
          ? "ข้อมูลครูที่เลือกเชื่อมกับบัญชีอื่นอยู่แล้ว"
          : message;
      return json({ error: safeMessage }, 400);
    }
  }),
};
