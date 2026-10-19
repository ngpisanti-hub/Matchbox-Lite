export type ScoreValue = {
  status: "SCORED" | "MISSING" | "ABSENT" | "EXEMPT" | "INCOMPLETE";
  score: number | null;
};
const codes: Record<string, ScoreValue["status"]> = {
  m: "MISSING",
  missing: "MISSING",
  ขส: "MISSING",
  ไม่ส่ง: "MISSING",
  a: "ABSENT",
  absent: "ABSENT",
  ข: "ABSENT",
  ขาด: "ABSENT",
  ขาดเรียน: "ABSENT",
  e: "EXEMPT",
  exempt: "EXEMPT",
  ย: "EXEMPT",
  ยกเว้น: "EXEMPT",
  i: "INCOMPLETE",
  incomplete: "INCOMPLETE",
  ร: "INCOMPLETE",
  รอแก้ไข: "INCOMPLETE",
};
export function parseScoreValue(raw: unknown, max: number): ScoreValue | null {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  const status = codes[text.toLowerCase()];
  if (status) return { status, score: null };
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text))
    throw new Error("ใช้คะแนนทศนิยมไม่เกิน 2 ตำแหน่ง หรือ M / A / E / I");
  const score = Number(text);
  if (!Number.isFinite(score) || score < 0 || score > max)
    throw new Error(`คะแนนต้องอยู่ระหว่าง 0–${max}`);
  return { status: "SCORED", score };
}
export function equalScore(a: ScoreValue | null, b: ScoreValue | null) {
  return a?.status === b?.status && a?.score === b?.score;
}
export function scoreLabel(value: ScoreValue | null) {
  return !value
    ? "—"
    : value.status === "SCORED"
      ? String(value.score)
      : { MISSING: "M", ABSENT: "A", EXEMPT: "E", INCOMPLETE: "I" }[
          value.status
        ];
}
