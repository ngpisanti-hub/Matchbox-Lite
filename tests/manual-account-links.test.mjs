import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { generatePasswordSetupLink } from "../supabase/functions/account-admin/manual-links.ts";
import { readSetupToken, redeemSetupToken } from "../src/lib/auth/manual-link.ts";

for (const type of ["invite", "recovery"]) {
  test(`${type} generates a fragment-only link without sending mail`, async () => {
    let input;
    const admin = { auth: { admin: {
      generateLink: async (value) => { input = value; return { data: { user: { id: "target" }, properties: { hashed_token: "fake-hash" } } }; },
      inviteUserByEmail: () => { throw new Error("must not send email"); },
    } } };
    const result = await generatePasswordSetupLink(admin, "teacher@example.test", type, "target");
    const url = new URL(result.actionLink);
    assert.equal(url.origin, "https://matchbox-lite.vercel.app");
    assert.equal(url.pathname, "/auth/setup");
    assert.equal(url.search, "");
    assert.deepEqual(readSetupToken(url.hash), { hash: "fake-hash", type });
    assert.equal(input.type, type);
  });
}

test("a generated link must belong to the expected stable account ID", async () => {
  const admin = { auth: { admin: { generateLink: async () => ({ data: { user: { id: "other" }, properties: { hashed_token: "fake-hash" } } }) } } };
  await assert.rejects(generatePasswordSetupLink(admin, "teacher@example.test", "recovery", "target"));
});

test("malformed tokens and unsupported operations are rejected", () => {
  for (const hash of ["", "#type=invite", "#token_hash=x&type=magiclink", "#token_hash=x&type=signup"]) assert.equal(readSetupToken(hash), null);
});

test("redemption requires a valid token and server-verified identity", async () => {
  let calls = 0;
  const auth = { verifyOtp: async () => { calls++; return { error: null }; }, getUser: async () => ({ data: { user: { id: "target" } }, error: null }) };
  assert.equal(await redeemSetupToken(null, auth), false);
  assert.equal(calls, 0);
  assert.equal(await redeemSetupToken({ hash: "fake-hash", type: "invite" }, auth), true);
  assert.equal(await redeemSetupToken({ hash: "fake-hash", type: "recovery" }, { ...auth, getUser: async () => ({ data: { user: null }, error: null }) }), false);
});

test("expired or used tokens cannot proceed using an existing login", async () => {
  const auth = { verifyOtp: async () => ({ error: new Error("expired") }), getUser: () => { throw new Error("must not reuse existing session"); } };
  assert.equal(await redeemSetupToken({ hash: "fake-hash", type: "recovery" }, auth), false);
});

function handlerContext({ actorAdmin = true, sameSchool = true, enabled = true, confirmed = true } = {}) {
  const generated = [];
  const audits = [];
  const configurations = [];
  const query = (data) => {
    const builder = { select: () => builder, eq: () => builder, maybeSingle: async () => ({ data }), then: (resolve) => Promise.resolve({ data }).then(resolve) };
    return builder;
  };
  const ctx = {
    userClaims: { sub: "actor" },
    supabase: { from: () => query(actorAdmin ? { school_id: "school" } : null) },
    supabaseAdmin: {
      rpc: async (_name, value) => { configurations.push(value); return {}; },
      from: (table) => table === "account_admin_events" ? { insert: async (value) => { audits.push(value); return {}; } } : query(sameSchool ? [{ role: "TEACHER", is_active: enabled }] : []),
      auth: { admin: {
        listUsers: async () => ({ data: { users: [] } }),
        getUserById: async () => ({ data: { user: { id: "target", email: "teacher@example.test", email_confirmed_at: confirmed ? "date" : null } } }),
        generateLink: async (input) => { generated.push(input); return { data: { user: { id: "target" }, properties: { hashed_token: "fake-secret" } } }; },
      } },
    },
  };
  const source = fs.readFileSync(new URL("../supabase/functions/account-admin/index.ts", import.meta.url), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, Response, URL, URLSearchParams, console: { error: () => {} }, require: (name) => {
    if (name === "@supabase/server") return { withSupabase: (_options, fn) => fn };
    if (name === "./manual-links.ts") return { generatePasswordSetupLink };
    return {};
  } });
  return { ctx, generated, audits, configurations, handler: exports.default.fetch };
}

const request = () => new Request("https://example.test/functions/v1/account-admin", { method: "POST", body: JSON.stringify({ operation: "generate-setup-link", schoolId: "school", targetUserId: "target" }) });

test("new manual accounts are provisioned without invoking email delivery", async () => {
  const fixture = handlerContext();
  const req = new Request("https://example.test/functions/v1/account-admin", { method: "POST", body: JSON.stringify({ operation: "invite", schoolId: "school", email: "teacher@example.test", displayName: "Teacher", roles: ["ADMIN"], teacherIds: [], delivery: "manual-link" }) });
  const response = await fixture.handler(req, fixture.ctx);
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.ok(data.actionLink.includes("/auth/setup#"));
  assert.equal(fixture.generated[0].type, "invite");
  assert.equal(fixture.configurations[0].p_target_user_id, "target");
  assert.equal(fixture.configurations[0].p_details.delivery, "manual-link");
  assert.equal(JSON.stringify(fixture.configurations).includes("fake-secret"), false);
});

for (const [name, settings, status] of [
  ["TEACHER actor", { actorAdmin: false }, 403],
  ["target in another school", { sameSchool: false }, 404],
  ["disabled target", { enabled: false }, 400],
]) {
  test(`${name} cannot generate a link`, async () => {
    const fixture = handlerContext(settings);
    const response = await fixture.handler(request(), fixture.ctx);
    assert.equal(response.status, status);
    assert.equal(fixture.generated.length, 0);
    assert.equal(fixture.audits.length, 0);
  });
}

for (const confirmed of [true, false]) {
  test(`ADMIN generates ${confirmed ? "recovery" : "invite"} with token-free audit`, async () => {
    const fixture = handlerContext({ confirmed });
    const response = await fixture.handler(request(), fixture.ctx);
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(fixture.generated[0].type, confirmed ? "recovery" : "invite");
    assert.ok(data.actionLink.includes("/auth/setup#"));
    assert.equal(fixture.audits[0].target_user_id, "target");
    assert.equal(fixture.audits[0].details.delivery, "manual-link");
    assert.equal(JSON.stringify(fixture.audits).includes("fake-secret"), false);
  });
}
