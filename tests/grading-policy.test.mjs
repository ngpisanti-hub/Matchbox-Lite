import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import Module, { createRequire } from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
const require = createRequire(import.meta.url);
function load(path, replacements = {}) {
  const loadedModule = new Module(import.meta.filename);
  loadedModule.require = (n) => replacements[n] ?? require(n);
  loadedModule._compile(
    ts.transpileModule(
      fs.readFileSync(new URL("../" + path, import.meta.url), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
          esModuleInterop: true,
        },
      },
    ).outputText,
    import.meta.filename,
  );
  return loadedModule.exports;
}
const resultHelpers = load("src/lib/academic/results.ts");
const year = "27000000-0000-4000-8000-000000000001";
function harness({
  actor = "ADMIN",
  fingerprint = "fresh",
  used = 1,
  saveError = null,
} = {}) {
  const calls = [];
  let guard = 0;
  const preview = {
    academic_year_id: year,
    rounding_enabled: true,
    decimal_places: 0,
    current_policy: { version: 1 },
    used_courses: used,
    preserved_courses: 1,
    changes: [],
    fingerprint,
  };
  const client = {
    rpc: async (name, args) => {
      calls.push([name, args]);
      return name === "preview_grading_policy"
        ? { data: preview, error: null }
        : { data: "new-policy", error: saveError };
    },
  };
  const { changeGradingPolicy } = load(
    "src/app/(protected)/admin/settings/grading-policy/actions.ts",
    {
      "next/cache": { revalidatePath: () => {} },
      "@/lib/auth/context": {
        requireRole: async (role) => {
          guard++;
          if (actor !== role) throw new Error("denied");
        },
      },
      "@/lib/supabase/server": { createClient: async () => client },
    },
  );
  return {
    action: changeGradingPolicy,
    calls,
    get guard() {
      return guard;
    },
  };
}
function form(mode = "preview") {
  const f = new FormData();
  f.set("academic_year_id", year);
  f.set("rounding_enabled", "yes");
  f.set("decimal_places", "0");
  f.set("mode", mode);
  f.set("fingerprint", "fresh");
  return f;
}
test("policy preview is Admin guarded and never saves", async () => {
  const h = harness();
  const r = await h.action({}, form());
  assert.equal(h.guard, 1);
  assert.equal(r.preview.fingerprint, "fresh");
  assert.deepEqual(
    h.calls.map((c) => c[0]),
    ["preview_grading_policy"],
  );
});
test("teacher is rejected before any data call", async () => {
  const h = harness({ actor: "TEACHER" });
  await assert.rejects(h.action({}, form()), /denied/);
  assert.equal(h.calls.length, 0);
});
test("stale confirmation returns a fresh preview without saving", async () => {
  const h = harness({ fingerprint: "new-data" });
  const r = await h.action({}, form("confirm"));
  assert.ok(r.error);
  assert.equal(r.preview.fingerprint, "new-data");
  assert.equal(h.calls.length, 1);
});
test("used-policy confirmation requires explicit batch acknowledgement", async () => {
  const h = harness();
  assert.ok((await h.action({}, form("confirm"))).error);
  assert.equal(h.calls.length, 1);
});
test("fresh acknowledged confirmation reaches the atomic database API", async () => {
  const h = harness();
  const f = form("confirm");
  f.set("acknowledge", "yes");
  assert.ok((await h.action({}, f)).message);
  assert.equal(h.calls[1][0], "save_grading_policy");
  assert.equal(h.calls[1][1].p_acknowledge, true);
  assert.equal(h.calls[1][1].p_fingerprint, "fresh");
});
test("unused policy can be confirmed without a used-policy acknowledgement", async () => {
  const h = harness({ used: 0 });
  assert.ok((await h.action({}, form("confirm"))).message);
  assert.equal(h.calls.length, 2);
});
test("race inside the database forces a new preview", async () => {
  const h = harness({ saveError: { message: "Policy preview changed" } });
  const f = form("confirm");
  f.set("acknowledge", "yes");
  const r = await h.action({}, f);
  assert.ok(r.error);
  assert.equal(r.preview, undefined);
});
for (const places of ["-1", "3", "0.5", "NaN", ""])
  test(`invalid rounding precision ${places} is denied before RPC`, async () => {
    const h = harness();
    const f = form();
    f.set("decimal_places", places);
    assert.ok((await h.action({}, f)).error);
    assert.equal(h.calls.length, 0);
  });
test("rounding checkbox off sends false, never display-only rounding", async () => {
  const h = harness();
  const f = form();
  f.delete("rounding_enabled");
  await h.action({}, f);
  assert.equal(h.calls[0][1].p_rounding_enabled, false);
});
test("special results retain precedence over numeric grades", () => {
  assert.equal(
    resultHelpers.displayGrade({ special_result: "R", grade_value: 4 }),
    "ร",
  );
  assert.equal(
    resultHelpers.displayGrade({ special_result: "MS", grade_value: 4 }),
    "มส",
  );
  assert.equal(
    resultHelpers.displayGrade({ special_result: null, grade_value: 3.5 }),
    "3.5",
  );
});
const { ResultsTable } = load(
  "src/app/(protected)/classes/[offeringId]/results/results-table.tsx",
  { "@/lib/academic/results": resultHelpers },
);
const row = {
  enrollment_id: "e",
  course_enrollment_id: null,
  student_name: "นักเรียน ทดสอบ",
  student_code: "001",
  enrollment_number: 1,
  raw_score: "79.995000000000000000",
  final_score: "80",
  grade_value: 4,
  special_result: null,
  unresolved_count: 1,
  ready: false,
  status: "PROVISIONAL",
  issues: ["UNRESOLVED"],
  categories: [],
};
test("review renders provisional warning, raw/final values, grade, unresolved count and full precision details", () => {
  const html = renderToStaticMarkup(
    React.createElement(ResultsTable, {
      workspace: {
        offering_id: "o",
        gradebook_status: "DRAFT",
        frozen: false,
        policy: { version: 1, rounding_enabled: true, decimal_places: 2 },
        rows: [row],
      },
    }),
  );
  for (const text of [
    "ผลชั่วคราว",
    "79.995000000000000000",
    "คะแนนที่ใช้เทียบเกรด",
    "รายการค้าง",
    "นักเรียน ทดสอบ",
  ])
    assert.ok(html.includes(text));
});
test("empty gradebook clearly says no results yet", () => {
  const html = renderToStaticMarkup(
    React.createElement(ResultsTable, {
      workspace: {
        offering_id: "o",
        gradebook_status: "DRAFT",
        frozen: false,
        rows: [],
      },
    }),
  );
  assert.ok(html.includes("ยังไม่มีผลการเรียน"));
});
test("historical review renders saved-snapshot notice", () => {
  const html = renderToStaticMarkup(
    React.createElement(ResultsTable, {
      workspace: {
        offering_id: "o",
        gradebook_status: "LOCKED",
        frozen: true,
        rows: [{ ...row, ready: true, status: "HISTORICAL", issues: [] }],
      },
    }),
  );
  assert.ok(html.includes("แสดงผลจากฉบับที่บันทึกไว้"));
  assert.ok(html.includes("ผลที่บันทึกไว้"));
});
