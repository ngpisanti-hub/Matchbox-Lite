import assert from "node:assert/strict";
import test from "node:test";

import { completeEmailLink } from "../src/lib/auth/email-link.ts";

function dependencies({ sessionError = null, user = { id: "test-user" }, userError = null } = {}) {
  const events = [];
  return {
    events,
    clearUrl: () => events.push("clear"),
    createAuth: () => {
      events.push("create");
      return {
        setSession: async (tokens) => {
          events.push(["session", tokens]);
          return { error: sessionError };
        },
        getUser: async () => {
          events.push("verify");
          return { data: { user }, error: userError };
        },
      };
    },
  };
}

const tokens = "access_token=test-access&refresh_token=test-refresh";

for (const type of ["invite", "recovery"]) {
  test(`${type} establishes and verifies a session before password setup`, async () => {
    const deps = dependencies();
    assert.equal(await completeEmailLink(new URL(`https://example.test/auth/callback#${tokens}&type=${type}`), deps), "/reset-password");
    assert.deepEqual(deps.events, ["clear", "create", ["session", { access_token: "test-access", refresh_token: "test-refresh" }], "verify"]);
  });
}

test("preserves password destination when a provider omits the type", async () => {
  assert.equal(await completeEmailLink(new URL(`https://example.test/auth/callback?next=/reset-password#${tokens}`), dependencies()), "/reset-password");
});

for (const fragment of ["", "error=access_denied&error_code=otp_expired", "access_token=test-access", `${tokens}&error=access_denied`]) {
  test(`invalid or incomplete links cannot reuse an existing login (${fragment || "empty"})`, async () => {
    const deps = dependencies();
    assert.equal(await completeEmailLink(new URL(`https://example.test/auth/callback#${fragment}`), deps), "/login?error=invalid-link");
    assert.deepEqual(deps.events, ["clear"]);
  });
}

test("rejects invalid session credentials", async () => {
  assert.equal(await completeEmailLink(new URL(`https://example.test/auth/callback#${tokens}`), dependencies({ sessionError: new Error("invalid") })), "/login?error=invalid-link");
});

test("does not trust a session without server-verified identity", async () => {
  assert.equal(await completeEmailLink(new URL(`https://example.test/auth/callback#${tokens}`), dependencies({ user: null })), "/login?error=invalid-link");
});

test("ignores an external or script destination", async () => {
  for (const next of ["//evil.test", "https://evil.test", "javascript:alert(1)", "/\\evil.test"]) {
    const url = new URL(`https://example.test/auth/callback#${tokens}&type=signup`);
    url.searchParams.set("next", next);
    assert.equal(await completeEmailLink(url, dependencies()), "/dashboard");
  }
});

test("unexpected SDK failures become safe errors", async () => {
  const deps = dependencies();
  deps.createAuth = () => { throw new Error("unavailable"); };
  assert.equal(await completeEmailLink(new URL(`https://example.test/auth/callback#${tokens}`), deps), "/login?error=invalid-link");
});
