import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import Module from "node:module";
import { createRequire } from "node:module";
import ts from "typescript";
import ExcelJS from "exceljs";
import JSZip from "jszip";
const require = createRequire(import.meta.url);
function load(name, extra = {}) {
  const source = fs.readFileSync(
    new URL(`../src/lib/academic/${name}.ts`, import.meta.url),
    "utf8",
  );
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const loadedModule = new Module(import.meta.filename);
  loadedModule.require = (n) => extra[n] ?? require(n);
  loadedModule._compile(result, import.meta.filename);
  return loadedModule.exports;
}
const values = load("score-value");
const {
  buildScoreWorkbook,
  readScoreWorkbook,
  extractTemplateCells,
  previewScoreImport,
} = load("score-excel", { "./score-value": values });
const aid = "d7000000-0000-4000-8000-000000000001",
  eid = "97000000-0000-4000-8000-000000000001",
  oid = "a7000000-0000-4000-8000-000000000001";
const id = "f7000000-0000-4000-8000-000000000001";
function manifest() {
  return {
    format: 1,
    offeringId: oid,
    assessments: [
      {
        id: aid,
        title: "ใบงานที่ 1",
        maxScore: 20,
        categoryId: "c7000000-0000-4000-8000-000000000001",
        categoryName: "งานระหว่างเรียน",
      },
    ],
    students: [
      {
        enrollmentId: eid,
        enrollmentNumber: 1,
        studentCode: "S001",
        studentName: "นักเรียน หนึ่ง",
      },
    ],
    scores: [],
  };
}
async function edited(value, m = manifest()) {
  const data = await buildScoreWorkbook(id, m, "ทดสอบ");
  const { book } = await readScoreWorkbook(data);
  book.getWorksheet("Scores").getRow(6).getCell(5).value = value;
  return book;
}
const parsed = (value) => ({
  cells: [{ enrollmentId: eid, assessmentId: aid, raw: value }],
  issues: [],
  blanks: 0,
});
const score = (value, version = "2026-10-19T10:00:00.000Z") => ({
  enrollmentId: eid,
  assessmentId: aid,
  status: "SCORED",
  score: value,
  version,
});

test("generated XLSX roundtrips stable IDs and protects all non-score cells", async () => {
  const m = manifest();
  const bytes = await buildScoreWorkbook(id, m, "ทดสอบ");
  const read = await readScoreWorkbook(bytes);
  assert.equal(read.templateId, id);
  assert.equal(read.offeringId, oid);
  const sheet = read.book.getWorksheet("Scores");
  assert.equal(sheet.getColumn(1).hidden, true);
  assert.equal(sheet.getRow(2).hidden, true);
  assert.equal(sheet.getRow(6).getCell(5).protection.locked, false);
  assert.equal(sheet.getRow(5).getCell(5).protection?.locked ?? true, true);
  assert.equal(sheet.views[0].xSplit, 4);
});
test("blank Excel cells preserve online scores", async () => {
  const m = manifest();
  m.scores = [score(12)];
  const book = await edited(null, m);
  const extracted = extractTemplateCells(book, m);
  const result = previewScoreImport(extracted, m, m);
  assert.equal(result.entries.length, 0);
  assert.equal(result.blanks, 1);
});
for (const [raw, status] of [
  ["M", "MISSING"],
  ["A", "ABSENT"],
  ["E", "EXEMPT"],
  ["I", "INCOMPLETE"],
  ["ขส", "MISSING"],
  ["ย", "EXEMPT"],
])
  test(`online and import agree for ${raw}`, () => {
    const result = previewScoreImport(parsed(raw), manifest(), manifest());
    assert.equal(result.entries[0].score_status, status);
    assert.equal(values.parseScoreValue(raw, 20).status, status);
  });
for (const raw of ["21", "-1", "oops", "NaN", "1.234", "=SUM(A1)", "-"])
  test(`invalid cell ${raw} skipped while valid cells survive`, () => {
    const p = parsed(raw);
    p.cells.push({ enrollmentId: eid, assessmentId: aid, raw: "15" });
    const result = previewScoreImport(p, manifest(), manifest());
    assert.equal(result.skipped, 1);
    assert.equal(result.entries.length, 1);
  });
test("zero is a real score, never a blank", () =>
  assert.equal(
    previewScoreImport(parsed(0), manifest(), manifest()).entries[0].score,
    0,
  ));
test("unchanged import is idempotent and emits no writes", () => {
  const m = manifest();
  m.scores = [score(12)];
  const result = previewScoreImport(parsed(12), m, m);
  assert.equal(result.unchanged, 1);
  assert.equal(result.entries.length, 0);
});
test("replacing online scores requires a conflict confirmation", () => {
  const exported = manifest(),
    current = manifest();
  current.scores = [score(10)];
  const result = previewScoreImport(parsed(12), exported, current);
  assert.equal(result.conflicts, 1);
  assert.equal(result.entries[0].expected_version, current.scores[0].version);
});
test("online deletion since export counts as a conflict", () => {
  const exported = manifest();
  exported.scores = [score(10)];
  assert.equal(
    previewScoreImport(parsed(12), exported, manifest()).conflicts,
    1,
  );
});
test("incompatible assignment max or category is skipped", () => {
  for (const field of ["maxScore", "categoryId"]) {
    const current = manifest();
    current.assessments[0][field] = field === "maxScore" ? 30 : "different";
    assert.equal(
      previewScoreImport(parsed(12), manifest(), current).skipped,
      1,
    );
  }
});
test("outdated templates still match a renamed assignment by UUID", () => {
  const current = manifest();
  current.assessments[0].title = "ชื่อใหม่";
  assert.equal(
    previewScoreImport(parsed(12), manifest(), current).entries.length,
    1,
  );
});
test("archived assignments and students no longer enrolled are skipped", () => {
  for (const field of ["assessments", "students"]) {
    const current = manifest();
    current[field] = [];
    assert.equal(
      previewScoreImport(parsed(12), manifest(), current).skipped,
      1,
    );
  }
});
test("new roster members and new assignments are never created from a file", () => {
  const current = manifest();
  current.students.push({ ...current.students[0], enrollmentId: "new" });
  current.assessments.push({ ...current.assessments[0], id: "new" });
  const result = previewScoreImport(parsed(12), manifest(), current);
  assert.equal(result.entries.length, 1);
  assert.equal(result.entries[0].enrollment_id, eid);
});
test("renamed students still match by UUID against the original template", () => {
  const current = manifest();
  current.students[0].studentName = "เปลี่ยนชื่อ";
  assert.equal(
    previewScoreImport(parsed(12), manifest(), current).changes[0].student,
    "เปลี่ยนชื่อ",
  );
});
test("edited header metadata is skipped", async () => {
  const m = manifest();
  const book = await edited(12);
  book.getWorksheet("Scores").getRow(3).getCell(5).value = 100;
  const p = extractTemplateCells(book, m);
  assert.equal(p.cells.length, 0);
  assert.equal(p.issues.length, 1);
});
test("duplicate student rows are all skipped", async () => {
  const m = manifest(),
    book = await edited(12);
  const s = book.getWorksheet("Scores");
  s.addRow(s.getRow(6).values);
  const p = extractTemplateCells(book, m);
  assert.equal(p.cells.length, 0);
  assert.equal(p.issues.length, 1);
});
test("duplicate assignment columns are all skipped", async () => {
  const m = manifest(),
    book = await edited(12);
  const s = book.getWorksheet("Scores");
  for (let r = 2; r <= 6; r++)
    s.getRow(r).getCell(6).value = s.getRow(r).getCell(5).value;
  const p = extractTemplateCells(book, m);
  assert.equal(p.cells.length, 0);
  assert.equal(p.issues.length, 1);
});
test("formulas are rejected rather than trusting cached results", async () => {
  const book = await edited({ formula: "1+1", result: 2 });
  await assert.rejects(
    readScoreWorkbook(Buffer.from(await book.xlsx.writeBuffer())),
    /สูตร/,
  );
});
test("macro payload in renamed XLSX is rejected", async () => {
  const bytes = await buildScoreWorkbook(id, manifest(), "ทดสอบ");
  const zip = await JSZip.loadAsync(bytes);
  zip.file("xl/vbaProject.bin", "test");
  await assert.rejects(
    readScoreWorkbook(await zip.generateAsync({ type: "nodebuffer" })),
    /มาโคร/,
  );
});
test("oversized uploads and foreign workbook formats are rejected", async () => {
  await assert.rejects(readScoreWorkbook(Buffer.alloc(4_000_001)), /4 MB/);
  const b = new ExcelJS.Workbook();
  b.addWorksheet("Sheet1");
  await assert.rejects(
    readScoreWorkbook(Buffer.from(await b.xlsx.writeBuffer())),
    /ต้นแบบ/,
  );
});

function actionHarness({
  current = manifest(),
  exported = manifest(),
  failure = null,
} = {}) {
  let writes = 0;
  const events = [];
  const supabase = {
    from: () => ({
      select() {
        return this;
      },
      eq() {
        return this;
      },
      single: async () => ({ data: { manifest: exported }, error: null }),
    }),
    rpc: async (_name, args) => {
      writes++;
      events.push(args.p_entries);
      return { data: args.p_entries.length, error: null };
    },
  };
  const source = fs.readFileSync(
    new URL(
      "../src/app/(protected)/classes/[offeringId]/scores/excel-actions.ts",
      import.meta.url,
    ),
    "utf8",
  );
  const loadedModule = new Module(import.meta.filename);
  const replacements = {
    "next/cache": { revalidatePath: () => {} },
    "@/lib/auth/context": {
      requireUserContext: async () => ({ school: { id: "school" } }),
    },
    "@/lib/supabase/server": { createClient: async () => supabase },
    "@/lib/academic/score-exchange": {
      loadScoreExchange: async () => {
        if (failure) throw new Error(failure);
        return { manifest: current };
      },
    },
    "@/lib/academic/score-excel": {
      extractTemplateCells,
      readScoreWorkbook,
      previewScoreImport,
    },
  };
  loadedModule.require = (n) => replacements[n] ?? require(n);
  loadedModule._compile(
    ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    import.meta.filename,
  );
  return {
    action: loadedModule.exports.processExcel,
    get writes() {
      return writes;
    },
    events,
  };
}
async function importForm(value, m = manifest()) {
  const book = await edited(value, m);
  const form = new FormData();
  form.set("offering_id", oid);
  form.set("mode", "preview");
  form.set("file", new File([await book.xlsx.writeBuffer()], "scores.xlsx"));
  return form;
}
test("server preview never writes and confirmation writes only reviewed valid cells", async () => {
  const h = actionHarness();
  const form = await importForm(12);
  const preview = await h.action({}, form);
  assert.equal(preview.preview.changes.length, 1);
  assert.equal(h.writes, 0);
  form.set("mode", "confirm");
  form.set("fingerprint", preview.fingerprint);
  const result = await h.action({}, form);
  assert.equal(result.done, true);
  assert.equal(h.writes, 1);
});
test("server rejects confirmation without first showing the current preview", async () => {
  const h = actionHarness();
  const form = await importForm(12);
  form.set("mode", "confirm");
  const result = await h.action({}, form);
  assert.ok(result.error);
  assert.equal(h.writes, 0);
});
test("server requires explicit batch approval before replacing online scores", async () => {
  const current = manifest();
  current.scores = [score(10)];
  const h = actionHarness({ current });
  const form = await importForm(12);
  const preview = await h.action({}, form);
  assert.equal(preview.preview.conflicts, 1);
  form.set("mode", "confirm");
  form.set("fingerprint", preview.fingerprint);
  assert.ok((await h.action({}, form)).error);
  assert.equal(h.writes, 0);
  form.set("overwrite", "yes");
  assert.equal((await h.action({}, form)).done, true);
  assert.equal(h.writes, 1);
});
test("concurrent online edit after preview resets confirmation", async () => {
  const current = manifest();
  const h = actionHarness({ current });
  const form = await importForm(12);
  const preview = await h.action({}, form);
  current.scores = [score(11)];
  form.set("mode", "confirm");
  form.set("fingerprint", preview.fingerprint);
  form.set("overwrite", "yes");
  const result = await h.action({}, form);
  assert.ok(result.error);
  assert.equal(result.preview.conflicts, 1);
  assert.notEqual(result.fingerprint, preview.fingerprint);
  assert.equal(h.writes, 0);
});
test("locked gradebook at confirm cannot import", async () => {
  const h = actionHarness({ failure: "สมุดคะแนนนี้ดูได้อย่างเดียว" });
  const form = await importForm(12);
  form.set("mode", "confirm");
  assert.ok((await h.action({}, form)).error);
  assert.equal(h.writes, 0);
});
test("file from another offering is rejected before any score write", async () => {
  const h = actionHarness();
  const form = await importForm(12);
  form.set("offering_id", "a7000000-0000-4000-8000-000000000002");
  assert.ok((await h.action({}, form)).error);
  assert.equal(h.writes, 0);
});
test("repeating an unchanged import produces no RPC or audit writes", async () => {
  const m = manifest();
  m.scores = [score(12)];
  const h = actionHarness({ current: m, exported: m });
  const form = await importForm(12, m);
  const preview = await h.action({}, form);
  form.set("mode", "confirm");
  form.set("fingerprint", preview.fingerprint);
  assert.equal((await h.action({}, form)).done, true);
  assert.equal(h.writes, 0);
});

test("gradebook loads scores beyond the API 1000-row default", async () => {
  const rows = Array.from({ length: 1001 }, (_, i) => ({
    assessment_id: aid,
    score: i % 20,
    score_status: "SCORED",
    updated_at: "2026-10-19T10:00:00Z",
    course_enrollments: { enrollment_id: String(i) },
  }));
  const ranges = [];
  const client = {
    from() {
      const q = {
        select() {
          return q;
        },
        eq() {
          return q;
        },
        order() {
          return q;
        },
        maybeSingle: async () => ({ data: { status: "DRAFT" }, error: null }),
        range: async (a, b) => {
          ranges.push([a, b]);
          return { data: rows.slice(a, b + 1), error: null };
        },
        then(resolve) {
          resolve({ data: [], error: null });
        },
      };
      return q;
    },
  };
  const { loadScoreEntryWorkspace } = load("score-data", {
    "server-only": {},
    "@/lib/supabase/server": { createClient: async () => client },
  });
  const result = await loadScoreEntryWorkspace(oid, "school");
  assert.equal(result.scores.length, 1001);
  assert.deepEqual(ranges, [
    [0, 999],
    [1000, 1999],
  ]);
});
