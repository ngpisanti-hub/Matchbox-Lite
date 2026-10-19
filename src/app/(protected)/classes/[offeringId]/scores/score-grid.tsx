"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";

import { parseScoreValue } from "@/lib/academic/score-value";
import type { RosterStudent } from "@/lib/academic/operations-data";
import type { SavedScore, ScoreAssessment, ScoreStatus } from "@/lib/academic/score-data";

import { saveScoreGrid, type SaveScoreState } from "./actions";

type StoredStatus = ScoreStatus | "NOT_GRADED";
type Cell = { raw: string; status: StoredStatus; score: number | null; error: string | null };
type Props = {
  offeringId: string;
  students: RosterStudent[];
  assessments: ScoreAssessment[];
  scores: SavedScore[];
  editable: boolean;
  onDirtyChange?: (dirty: boolean) => void;
};

const initialActionState: SaveScoreState = { status: "idle", message: "" };
const statusText: Record<StoredStatus, string> = {
  NOT_GRADED: "",
  SCORED: "",
  MISSING: "ขส",
  ABSENT: "ข",
  EXEMPT: "ย",
  INCOMPLETE: "ร",
};
const specialStatuses: Record<string, StoredStatus> = {
  "ขส": "MISSING", "ไม่ส่ง": "MISSING", "missing": "MISSING", "m": "MISSING",
  "ข": "ABSENT", "ขาด": "ABSENT", "ขาดเรียน": "ABSENT", "absent": "ABSENT", "a": "ABSENT",
  "ย": "EXEMPT", "ยกเว้น": "EXEMPT", "exempt": "EXEMPT", "e": "EXEMPT",
  "ร": "INCOMPLETE", "รอแก้ไข": "INCOMPLETE", "incomplete": "INCOMPLETE", "i": "INCOMPLETE",
  "-": "NOT_GRADED",
};

function key(enrollmentId: string, assessmentId: string) {
  return `${enrollmentId}:${assessmentId}`;
}

function savedCell(item: SavedScore): Cell {
  return {
    raw: item.status === "SCORED" ? String(item.score ?? "") : statusText[item.status],
    status: item.status,
    score: item.score,
    error: null,
  };
}

function emptyCell(): Cell {
  return { raw: "", status: "NOT_GRADED", score: null, error: null };
}

function parseCell(raw: string, maximum: number): Cell {
  const normalized = raw.trim();
  if (!normalized) return emptyCell();
  const special = specialStatuses[normalized.toLocaleLowerCase("th")];
  if (special) return { raw: statusText[special], status: special, score: null, error: null };
  try {
    const value = parseScoreValue(normalized, maximum)!;
    return {raw:normalized,status:value.status,score:value.score,error:null};
  } catch(error) {
    return {raw,status:"NOT_GRADED",score:null,error:error instanceof Error?error.message:"ข้อมูลไม่ถูกต้อง"};
  }
}

function sameCell(left: Cell, right: Cell) {
  return left.status === right.status && left.score === right.score;
}

export function ScoreGrid({ offeringId, students, assessments, scores, editable, onDirtyChange }: Props) {
  const startingCells = useMemo(() => {
    const result: Record<string, Cell> = {};
    for (const score of scores) result[key(score.enrollmentId, score.assessmentId)] = savedCell(score);
    return result;
  }, [scores]);
  const [cells, setCells] = useState<Record<string, Cell>>(startingCells);
  const [baseline, setBaseline] = useState<Record<string, Cell>>(startingCells);
  const [filter, setFilter] = useState<"ALL" | "UNRESOLVED">("ALL");
  const [actionState, formAction, pending] = useActionState(saveScoreGrid, initialActionState);
  const submittedCells = useRef<Record<string, Cell>>(startingCells);
  const lastSavedAt = useRef<string | undefined>(undefined);

  const dirtyKeys = useMemo(() => students.flatMap((student) => assessments.flatMap((assessment) => {
    const cellKey = key(student.enrollmentId, assessment.id);
    const current = cells[cellKey] ?? emptyCell();
    const original = baseline[cellKey] ?? emptyCell();
    return !current.error && sameCell(current, original) ? [] : [cellKey];
  })), [assessments, baseline, cells, students]);

  useEffect(() => { onDirtyChange?.(dirtyKeys.length > 0); }, [dirtyKeys.length, onDirtyChange]);

  const [lastStartingCells, setLastStartingCells] = useState(startingCells);
  if (lastStartingCells !== startingCells) {
    setLastStartingCells(startingCells);
    if (!dirtyKeys.length) {
      setCells(startingCells);
      setBaseline(startingCells);
    }
  }

  const invalidCount = useMemo(() => Object.values(cells).filter((cell) => cell.error).length, [cells]);
  const unresolvedStudents = useMemo(() => new Set(students.filter((student) => assessments.some((assessment) => {
    const status = (cells[key(student.enrollmentId, assessment.id)] ?? emptyCell()).status;
    return status !== "SCORED" && status !== "EXEMPT";
  })).map((student) => student.enrollmentId)), [assessments, cells, students]);
  const shownStudents = filter === "ALL" ? students : students.filter((student) => unresolvedStudents.has(student.enrollmentId));

  const entries = useMemo(() => dirtyKeys.map((cellKey) => {
    const [enrollmentId, assessmentId] = cellKey.split(":");
    const cell = cells[cellKey] ?? emptyCell();
    return {
      enrollment_id: enrollmentId,
      assessment_id: assessmentId,
      score_status: cell.status,
      score: cell.status === "SCORED" ? cell.score : null,
    };
  }), [cells, dirtyKeys]);

  useEffect(() => {
    if (actionState.status === "success" && actionState.savedAt && actionState.savedAt !== lastSavedAt.current) {
      lastSavedAt.current = actionState.savedAt;
      setBaseline(submittedCells.current);
    }
  }, [actionState, cells]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirtyKeys.length) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyKeys.length]);

  function updateCell(enrollmentId: string, assessment: ScoreAssessment, raw: string) {
    const cellKey = key(enrollmentId, assessment.id);
    setCells((current) => ({ ...current, [cellKey]: parseCell(raw, assessment.maxScore) }));
  }

  function moveOnEnter(event: React.KeyboardEvent<HTMLInputElement>, rowIndex: number, columnIndex: number) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const direction = event.shiftKey ? -1 : 1;
    const target = document.querySelector<HTMLInputElement>(`[data-score-row="${rowIndex + direction}"][data-score-column="${columnIndex}"]`);
    target?.focus();
    target?.select();
  }

  function pasteGrid(event: React.ClipboardEvent<HTMLInputElement>, startRow: number, startColumn: number) {
    if (!editable) return;
    const text = event.clipboardData.getData("text/plain");
    if (!text.includes("\t") && !text.includes("\n") && !text.includes("\r")) return;
    event.preventDefault();
    const rows = text.replace(/\r/g, "").split("\n");
    if (rows.at(-1) === "") rows.pop();
    setCells((current) => {
      const next = { ...current };
      rows.forEach((row, rowOffset) => {
        row.split("\t").forEach((raw, columnOffset) => {
          const student = shownStudents[startRow + rowOffset];
          const assessment = assessments[startColumn + columnOffset];
          if (student && assessment) next[key(student.enrollmentId, assessment.id)] = parseCell(raw, assessment.maxScore);
        });
      });
      return next;
    });
  }

  return (
    <form action={formAction} onSubmit={() => { submittedCells.current = cells; }} className="score-workspace">
      <input name="course_offering_id" type="hidden" value={offeringId} />
      <input name="entries" type="hidden" value={JSON.stringify(entries)} />

      <section className="score-toolbar" aria-label="เครื่องมือกรอกคะแนน">
        <div className="score-legend">
          <strong>พิมพ์คะแนนได้ทันที</strong>
          <span><b>ขส</b> ไม่ส่ง</span><span><b>ข</b> ขาดเรียน</span><span><b>ย</b> ยกเว้น</span><span><b>ร</b> รอแก้ไข</span>
        </div>
        <div className="score-actions">
          <label>แสดง
            <select value={filter} onChange={(event) => setFilter(event.target.value as "ALL" | "UNRESOLVED")}>
              <option value="ALL">นักเรียนทั้งหมด</option>
              <option value="UNRESOLVED">เฉพาะที่ยังไม่ครบ ({unresolvedStudents.size})</option>
            </select>
          </label>
          <div className="save-indicator" aria-live="polite">
            {pending ? "กำลังบันทึก…" : invalidCount ? `ต้องแก้ ${invalidCount} ช่อง` : dirtyKeys.length ? `ยังไม่บันทึก ${dirtyKeys.length} ช่อง` : actionState.status === "success" ? "บันทึกแล้ว" : "ข้อมูลล่าสุด"}
          </div>
          {editable ? <button className="button button-primary" disabled={pending || !dirtyKeys.length || invalidCount > 0} type="submit">บันทึกคะแนน</button> : null}
        </div>
      </section>

      {actionState.status === "error" ? <p className="form-message form-message-error" role="alert">{actionState.message}</p> : null}
      {!editable ? <p className="form-message form-message-error">สมุดคะแนนถูกส่งหรือล็อกแล้ว จึงดูได้อย่างเดียว</p> : null}

      <section className="score-grid-panel">
        <div className="score-grid-wrap">
          <table className="score-grid-table">
            <thead><tr><th className="score-sticky-number">เลขที่</th><th className="score-sticky-student">นักเรียน</th>{assessments.map((assessment) => <th key={assessment.id}><span>{assessment.title}</span><small>{assessment.categoryName} · เต็ม {assessment.maxScore}</small></th>)}</tr></thead>
            <tbody>{shownStudents.map((student, rowIndex) => {
              return <tr key={student.enrollmentId}><td className="score-sticky-number">{student.enrollmentNumber ?? "—"}</td><th className="score-sticky-student"><span>{student.studentName}</span><small>{student.studentCode}</small></th>{assessments.map((assessment, columnIndex) => {
                const cell = cells[key(student.enrollmentId, assessment.id)] ?? emptyCell();
                return <td className={cell.error ? "score-cell-invalid" : cell.status !== "SCORED" && cell.status !== "NOT_GRADED" ? "score-cell-special" : ""} key={assessment.id} title={cell.error ?? undefined}>
                  <input
                    aria-label={`${student.studentName} ${assessment.title}`}
                    data-score-column={columnIndex}
                    data-score-row={rowIndex}
                    disabled={!editable || pending}
                    inputMode="decimal"
                    onChange={(event) => updateCell(student.enrollmentId, assessment, event.target.value)}
                    onFocus={(event) => event.currentTarget.select()}
                    onKeyDown={(event) => moveOnEnter(event, rowIndex, columnIndex)}
                    onPaste={(event) => pasteGrid(event, rowIndex, columnIndex)}
                    placeholder="—"
                    value={cell.raw}
                  />
                  {cell.error ? <span>{cell.error}</span> : null}
                </td>;
              })}</tr>;
            })}</tbody>
          </table>
        </div>
        {!shownStudents.length ? <div className="empty-state compact-empty"><p>{filter === "UNRESOLVED" ? "กรอกคะแนนครบแล้ว" : "ยังไม่มีนักเรียนในห้องนี้"}</p></div> : null}
      </section>
    </form>
  );
}
