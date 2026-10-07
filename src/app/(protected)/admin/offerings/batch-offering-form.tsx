"use client";

import { useMemo, useRef, useState } from "react";

import type { AcademicOption } from "@/lib/academic/operations-data";

import { createCourseOfferingsBatch } from "../classes/actions";

type SimpleOption = Pick<AcademicOption, "value" | "label">;
type AssignmentRow = { key: number; subjectId: string; teacherId: string };

type Props = {
  terms: AcademicOption[];
  sections: AcademicOption[];
  subjects: SimpleOption[];
  teachers: SimpleOption[];
};

export function BatchOfferingForm({ terms, sections, subjects, teachers }: Props) {
  const defaultTerm = terms.find((term) => term.status === "ACTIVE") ?? terms[0];
  const firstGrade = sections.find((section) => section.academicYearId === defaultTerm?.academicYearId);
  const nextKey = useRef(2);
  const [termId, setTermId] = useState(defaultTerm?.value ?? "");
  const [gradeLevelId, setGradeLevelId] = useState(firstGrade?.gradeLevelId ?? "");
  const [selectedSections, setSelectedSections] = useState<string[]>([]);
  const [rows, setRows] = useState<AssignmentRow[]>([{ key: 1, subjectId: "", teacherId: "" }]);

  const selectedTerm = terms.find((term) => term.value === termId);
  const yearSections = useMemo(
    () => sections.filter((section) => section.academicYearId === selectedTerm?.academicYearId),
    [sections, selectedTerm?.academicYearId],
  );
  const gradeLevels = useMemo(() => {
    const found = new Map<string, string>();
    yearSections.forEach((section) => {
      if (section.gradeLevelId) found.set(section.gradeLevelId, section.gradeLevelName ?? "—");
    });
    return [...found].map(([value, label]) => ({ value, label }));
  }, [yearSections]);
  const visibleSections = yearSections.filter((section) => section.gradeLevelId === gradeLevelId);
  const chosenSubjects = new Set(rows.map((row) => row.subjectId).filter(Boolean));
  const completeRows = rows.filter((row) => row.subjectId && row.teacherId).length;
  const offeringCount = selectedSections.length * completeRows;
  const ready = Boolean(termId && selectedSections.length && completeRows === rows.length);

  function changeTerm(value: string) {
    const term = terms.find((item) => item.value === value);
    const nextSections = sections.filter((section) => section.academicYearId === term?.academicYearId);
    setTermId(value);
    setGradeLevelId(nextSections[0]?.gradeLevelId ?? "");
    setSelectedSections([]);
  }

  function changeGrade(value: string) {
    setGradeLevelId(value);
    setSelectedSections([]);
  }

  function toggleSection(sectionId: string) {
    setSelectedSections((current) => current.includes(sectionId)
      ? current.filter((id) => id !== sectionId)
      : [...current, sectionId]);
  }

  function updateRow(key: number, field: "subjectId" | "teacherId", value: string) {
    setRows((current) => current.map((row) => row.key === key ? { ...row, [field]: value } : row));
  }

  function addRow() {
    setRows((current) => [...current, { key: nextKey.current++, subjectId: "", teacherId: "" }]);
  }

  function removeRow(key: number) {
    setRows((current) => current.length === 1 ? current : current.filter((row) => row.key !== key));
  }

  return (
    <form action={createCourseOfferingsBatch} className="setup-form batch-offering-form">
      <div className="batch-step">
        <div className="batch-step-heading"><span>1</span><div><h3>เลือกภาคเรียนและห้อง</h3><p>เลือกหลายห้องในระดับชั้นเดียวกันได้</p></div></div>
        <div className="form-grid">
          <label className="field">ภาคเรียน
            <select name="term_id" onChange={(event) => changeTerm(event.target.value)} required value={termId}>
              <option value="">เลือกภาคเรียน</option>
              {terms.map((term) => <option key={term.value} value={term.value}>{term.label}</option>)}
            </select>
          </label>
          <label className="field">ระดับชั้น
            <select onChange={(event) => changeGrade(event.target.value)} required value={gradeLevelId}>
              <option value="">เลือกระดับชั้น</option>
              {gradeLevels.map((grade) => <option key={grade.value} value={grade.value}>{grade.label}</option>)}
            </select>
          </label>
        </div>
        <fieldset className="batch-checklist">
          <legend>ห้องเรียน</legend>
          {visibleSections.map((section) => <label key={section.value} className="batch-check-option">
            <input
              checked={selectedSections.includes(section.value)}
              name="section_ids"
              onChange={() => toggleSection(section.value)}
              type="checkbox"
              value={section.value}
            />
            <span>{section.label}</span>
          </label>)}
          {!visibleSections.length ? <p className="batch-empty">ไม่มีห้องเรียนในระดับชั้นนี้</p> : null}
        </fieldset>
      </div>

      <div className="batch-step">
        <div className="batch-step-heading"><span>2</span><div><h3>จับคู่รายวิชากับครู</h3><p>แต่ละคู่จะถูกสร้างให้ครบทุกห้องที่เลือก</p></div></div>
        <div className="batch-assignment-list">
          {rows.map((row, index) => <div className="batch-assignment-row" key={row.key}>
            <strong>{index + 1}</strong>
            <label className="field">รายวิชา
              <select
                name="subject_ids"
                onChange={(event) => updateRow(row.key, "subjectId", event.target.value)}
                required
                value={row.subjectId}
              >
                <option value="">เลือกรายวิชา</option>
                {subjects.map((subject) => <option
                  disabled={chosenSubjects.has(subject.value) && subject.value !== row.subjectId}
                  key={subject.value}
                  value={subject.value}
                >{subject.label}</option>)}
              </select>
            </label>
            <label className="field">ครูผู้สอนหลัก
              <select
                name="teacher_ids"
                onChange={(event) => updateRow(row.key, "teacherId", event.target.value)}
                required
                value={row.teacherId}
              >
                <option value="">เลือกครู</option>
                {teachers.map((teacher) => <option key={teacher.value} value={teacher.value}>{teacher.label}</option>)}
              </select>
            </label>
            <button
              aria-label={`ลบคู่ที่ ${index + 1}`}
              className="table-action table-action-danger batch-remove"
              disabled={rows.length === 1}
              onClick={() => removeRow(row.key)}
              type="button"
            >ลบ</button>
          </div>)}
        </div>
        <button className="button button-secondary batch-add" onClick={addRow} type="button">+ เพิ่มรายวิชา</button>
      </div>

      <div className="batch-submit-row">
        <p><strong>{completeRows}</strong> วิชา × <strong>{selectedSections.length}</strong> ห้อง = <strong>{offeringCount}</strong> รายการ</p>
        <button className="button button-primary" disabled={!ready} type="submit">สร้าง {offeringCount} รายการ</button>
      </div>
    </form>
  );
}
