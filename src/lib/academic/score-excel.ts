import ExcelJS from "exceljs";
import JSZip from "jszip";
import {
  equalScore,
  parseScoreValue,
  scoreLabel,
  type ScoreValue,
} from "./score-value";

export type TemplateAssessment = {
  id: string;
  title: string;
  maxScore: number;
  categoryId: string;
  categoryName: string;
};
export type TemplateStudent = {
  enrollmentId: string;
  enrollmentNumber: number | null;
  studentCode: string;
  studentName: string;
};
export type TemplateScore = ScoreValue & {
  enrollmentId: string;
  assessmentId: string;
  version: string;
};
export type TemplateManifest = {
  format: 1;
  offeringId: string;
  assessments: TemplateAssessment[];
  students: TemplateStudent[];
  scores: TemplateScore[];
};
export type ParsedCell = {
  enrollmentId: string;
  assessmentId: string;
  raw: string | number;
};
export type ParsedTemplate = {
  templateId: string;
  cells: ParsedCell[];
  issues: string[];
  blanks: number;
};
export type ImportEntry = {
  enrollment_id: string;
  assessment_id: string;
  score_status: string;
  score: number | null;
  expected_version: string | null;
  expected_status: string | null;
  expected_score: number | null;
  max_score: number;
  category_id: string;
};
export type ImportPreview = {
  changes: {
    student: string;
    assignment: string;
    before: string;
    after: string;
    conflict: boolean;
  }[];
  entries: ImportEntry[];
  issues: string[];
  unchanged: number;
  blanks: number;
  conflicts: number;
  skipped: number;
};
const key = (e: string, a: string) => `${e}:${a}`;
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LIMIT = 10_000;

export async function buildScoreWorkbook(
  templateId: string,
  manifest: TemplateManifest,
  title: string,
) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Scores", {
    views: [{ state: "frozen", xSplit: 4, ySplit: 5 }],
  });
  const meta = book.addWorksheet("Matchbox", { state: "veryHidden" });
  meta.addRow(["MATCHBOX_SCORE_TEMPLATE", 1, templateId, manifest.offeringId]);
  sheet.addRow([
    "",
    title,
    "",
    "",
    "กรอกเฉพาะช่องสีเหลือง · M ไม่ส่ง / A ขาด / E ยกเว้น / I รอแก้ไข · ช่องว่างคงคะแนนเดิม",
  ]);
  sheet.mergeCells("B1:D1");
  sheet.getRow(1).height = 32;
  sheet.getRow(1).alignment = { vertical: "middle", wrapText: true };
  sheet.addRow([
    "Enrollment ID",
    "",
    "",
    "",
    ...manifest.assessments.map((a) => a.id),
  ]);
  sheet.addRow([
    "คะแนนเต็ม",
    "",
    "",
    "",
    ...manifest.assessments.map((a) => a.maxScore),
  ]);
  sheet.addRow([
    "Category ID",
    "",
    "",
    "",
    ...manifest.assessments.map((a) => a.categoryId),
  ]);
  sheet.addRow([
    "",
    "เลขที่",
    "รหัสนักเรียน",
    "ชื่อ–นามสกุล",
    ...manifest.assessments.map((a) => a.title),
  ]);
  sheet.getRow(2).hidden = true;
  sheet.getRow(4).hidden = true;
  sheet.getColumn(1).hidden = true;
  sheet.getColumn(2).width = 8;
  sheet.getColumn(3).width = 15;
  sheet.getColumn(4).width = 34;
  const scores = new Map(
    manifest.scores.map((s) => [key(s.enrollmentId, s.assessmentId), s]),
  );
  manifest.students.forEach((s) => {
    const row = sheet.addRow([
      s.enrollmentId,
      s.enrollmentNumber,
      s.studentCode,
      s.studentName,
      ...manifest.assessments.map((a) => {
        const v = scores.get(key(s.enrollmentId, a.id));
        return v ? (v.status === "SCORED" ? v.score : scoreLabel(v)) : null;
      }),
    ]);
    manifest.assessments.forEach((a, i) => {
      const cell = row.getCell(i + 5);
      cell.protection = { locked: false };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFFF2CC" },
      };
      cell.note = `เต็ม ${a.maxScore} · ${a.categoryName} · M/A/E/I · ช่องว่างไม่ลบคะแนน`;
    });
  });
  manifest.assessments.forEach((_, i) => {
    sheet.getColumn(i + 5).width = 19;
  });
  [3, 5].forEach((i) => {
    sheet.getRow(i).font = { bold: true };
  });
  await sheet.protect(templateId, {
    selectLockedCells: true,
    selectUnlockedCells: true,
    spinCount: 1000,
  });
  return Buffer.from(await book.xlsx.writeBuffer());
}

export async function readScoreWorkbook(
  bytes: Buffer,
): Promise<{ book: ExcelJS.Workbook; templateId: string; offeringId: string }> {
  if (bytes.length > 4_000_000) throw new Error("ไฟล์ต้องไม่เกิน 4 MB");
  const zip = await JSZip.loadAsync(bytes);
  let expanded = 0;
  for (const [name, file] of Object.entries(zip.files)) {
    if (/vbaProject|externalLinks|activeX/i.test(name))
      throw new Error("ไม่รองรับมาโครหรือลิงก์ภายนอก");
    expanded +=
      (file as unknown as { _data?: { uncompressedSize?: number } })._data
        ?.uncompressedSize ?? 0;
  }
  if (expanded > 20_000_000 || Object.keys(zip.files).length > 500)
    throw new Error("ไฟล์มีขนาดข้อมูลมากเกินไป");
  const contentTypes = await zip.file("[Content_Types].xml")?.async("string");
  if (contentTypes && /macroEnabled/i.test(contentTypes))
    throw new Error("ไม่รองรับมาโคร");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes as unknown as ExcelJS.Buffer);
  for (const sheet of book.worksheets) {
    if (sheet.rowCount > 1500 || sheet.columnCount > 205)
      throw new Error("ไฟล์มีแถวหรือคอลัมน์มากเกินไป");
    sheet.eachRow((row) =>
      row.eachCell((cell) => {
        if (cell.type === ExcelJS.ValueType.Formula)
          throw new Error("ไม่รองรับสูตร Excel กรุณาวางเป็นค่าเท่านั้น");
      }),
    );
  }
  const meta = book.getWorksheet("Matchbox")?.getRow(1);
  const templateId = String(meta?.getCell(3).value ?? "");
  const offeringId = String(meta?.getCell(4).value ?? "");
  if (
    meta?.getCell(1).value !== "MATCHBOX_SCORE_TEMPLATE" ||
    meta.getCell(2).value !== 1 ||
    !uuid.test(templateId) ||
    !uuid.test(offeringId)
  )
    throw new Error("ใช้ไฟล์ต้นแบบที่ดาวน์โหลดจากรายวิชานี้เท่านั้น");
  return { book, templateId, offeringId };
}

export function extractTemplateCells(
  book: ExcelJS.Workbook,
  manifest: TemplateManifest,
): ParsedTemplate {
  const sheet = book.getWorksheet("Scores");
  if (!sheet) throw new Error("ไม่พบแผ่น Scores ในไฟล์ต้นแบบ");
  const cells: ParsedCell[] = [];
  const issues: string[] = [];
  let blanks = 0;
  const assignments = new Map(manifest.assessments.map((a) => [a.id, a]));
  const students = new Map(manifest.students.map((s) => [s.enrollmentId, s]));
  const columns = new Map<string, number[]>();
  const rows = new Map<string, number[]>();
  for (let c = 5; c <= sheet.columnCount; c++) {
    const id = String(sheet.getRow(2).getCell(c).value ?? "");
    columns.set(id, [...(columns.get(id) ?? []), c]);
  }
  for (let r = 6; r <= sheet.rowCount; r++) {
    const id = String(sheet.getRow(r).getCell(1).value ?? "");
    rows.set(id, [...(rows.get(id) ?? []), r]);
  }
  for (const [id, cols] of columns) {
    const a = assignments.get(id);
    if (!a || cols.length !== 1) {
      issues.push(`ข้ามคอลัมน์ ${cols.join(", ")}: รหัสงานไม่ตรงหรือซ้ำ`);
      continue;
    }
    const c = cols[0];
    if (
      sheet.getRow(3).getCell(c).value !== a.maxScore ||
      sheet.getRow(4).getCell(c).value !== a.categoryId ||
      sheet.getRow(5).getCell(c).value !== a.title
    ) {
      issues.push(`ข้าม ${a.title}: ข้อมูลหัวคอลัมน์ถูกแก้ไข`);
      continue;
    }
    for (const [eid, rs] of rows) {
      const s = students.get(eid);
      if (!s || rs.length !== 1) continue;
      const r = sheet.getRow(rs[0]);
      if (
        r.getCell(2).value !== s.enrollmentNumber ||
        r.getCell(3).value !== s.studentCode ||
        r.getCell(4).value !== s.studentName
      )
        continue;
      const value = r.getCell(c).value;
      if (value === null || value === undefined || value === "") {
        blanks++;
        continue;
      }
      if (typeof value !== "string" && typeof value !== "number") {
        issues.push(`${s.studentName} · ${a.title}: รูปแบบเซลล์ไม่ถูกต้อง`);
        continue;
      }
      cells.push({ enrollmentId: eid, assessmentId: id, raw: value });
      if (cells.length > LIMIT)
        throw new Error("นำเข้าได้ไม่เกิน 10,000 ช่องต่อครั้ง");
    }
  }
  for (const [id, rs] of rows) {
    const s = students.get(id);
    const r = sheet.getRow(rs[0]);
    if (
      !s ||
      rs.length !== 1 ||
      r.getCell(2).value !== s.enrollmentNumber ||
      r.getCell(3).value !== s.studentCode ||
      r.getCell(4).value !== s.studentName
    )
      issues.push(`ข้ามแถว ${rs.join(", ")}: ข้อมูลนักเรียนไม่ตรงหรือรหัสซ้ำ`);
  }
  return { templateId: "", cells, issues, blanks };
}

export function previewScoreImport(
  parsed: ParsedTemplate,
  exported: TemplateManifest,
  current: TemplateManifest,
): ImportPreview {
  const assessments = new Map(current.assessments.map((a) => [a.id, a]));
  const originalAssignments = new Map(
    exported.assessments.map((a) => [a.id, a]),
  );
  const students = new Map(current.students.map((s) => [s.enrollmentId, s]));
  const saved = new Map(
    current.scores.map((s) => [key(s.enrollmentId, s.assessmentId), s]),
  );
  const original = new Map(
    exported.scores.map((s) => [key(s.enrollmentId, s.assessmentId), s]),
  );
  const result: ImportPreview = {
    changes: [],
    entries: [],
    issues: [...parsed.issues],
    unchanged: 0,
    blanks: parsed.blanks,
    conflicts: 0,
    skipped: parsed.issues.length,
  };
  for (const cell of parsed.cells) {
    const a = assessments.get(cell.assessmentId);
    const old = originalAssignments.get(cell.assessmentId);
    const s = students.get(cell.enrollmentId);
    try {
      if (
        !a ||
        !old ||
        a.maxScore !== old.maxScore ||
        a.categoryId !== old.categoryId
      )
        throw new Error("งานถูกเปลี่ยนโครงสร้างหรือเก็บถาวรแล้ว");
      if (!s) throw new Error("นักเรียนไม่ได้อยู่ในห้องปัจจุบัน");
      const value = parseScoreValue(cell.raw, a.maxScore);
      if (!value) {
        result.blanks++;
        continue;
      }
      const before = saved.get(key(s.enrollmentId, a.id)) ?? null;
      if (equalScore(value, before)) {
        result.unchanged++;
        continue;
      }
      const base = original.get(key(s.enrollmentId, a.id)) ?? null;
      const conflict = before !== null || !equalScore(before, base);
      if (conflict) result.conflicts++;
      result.changes.push({
        student: s.studentName,
        assignment: a.title,
        before: scoreLabel(before),
        after: scoreLabel(value),
        conflict,
      });
      result.entries.push({
        enrollment_id: s.enrollmentId,
        assessment_id: a.id,
        score_status: value.status,
        score: value.score,
        expected_version: before?.version ?? null,
        expected_status: before?.status ?? null,
        expected_score: before?.score ?? null,
        max_score: a.maxScore,
        category_id: a.categoryId,
      });
    } catch (e) {
      result.skipped++;
      result.issues.push(
        `${s?.studentName ?? cell.enrollmentId} · ${a?.title ?? cell.assessmentId}: ${e instanceof Error ? e.message : "ข้อมูลไม่ถูกต้อง"}`,
      );
    }
  }
  return result;
}
