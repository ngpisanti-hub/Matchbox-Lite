# Stage 5R — Gradebook workflow and Excel score exchange

Implemented scope: 5R-A through 5R-E, following the locked Planning decisions.

## 5R-A — Start with the roster

Opening a class opens its gradebook, including an empty assignment grid with the live roster. An editable offering without any categories receives one default **งานระหว่างเรียน (Classwork), 100%** category; existing configurations are preserved. Quick Add requires a title, positive maximum score, and active category. It atomically creates and activates the assignment, ready for scoring. Dates are optional; supplied dates must remain within the semester.

Score entry and assignment activation no longer require 100% category weights. Teachers can adjust weights after recording scores. Exactly 100% is enforced by the database before finalization. Existing protections against changing scored assignment maxima/categories, deleting referenced records, and editing archived assignments remain.

## 5R-B — Compact controls

The gradebook toolbar contains **เพิ่มงาน | หมวดคะแนน | Excel**. Category editing stays in a compact side panel. The weight total is informational during entry. The advanced setup page remains available for ordering, archival, and detailed assignment maintenance. Unsaved score edits block setup/import controls until saved.

## 5R-C — System XLSX template

The Excel menu exports the existing active assignments and current live roster, preserving roster order and current score/status values. Only yellow score cells are unlocked. Stable enrollment and assignment UUIDs, maximum scores, and category IDs identify cells; display names do not identify records. An immutable RLS-protected export snapshot anchors file validation and the exported score baseline. Template UUIDs are identifiers, not access credentials.

The file has frozen names/header rows, protected labels, hidden ID rows/column, and a hidden template metadata sheet. Limits: .xlsx only, 4 MB upload, 20 MB expanded ZIP content, 10,000 score cells, 200 assignments and 1,000 students per exported template. Formulas, macro payloads, external workbook links, and unsupported workbook formats are rejected.

## 5R-D — Preview and confirm

Imports update scores only; they never create students, enrollments, assignments, or categories. Blank cells leave online scores unchanged. Numeric zero is retained. Online and Excel entry share numeric/status validation, including two decimal places, maximum score limits, and M/A/E/I (Missing/Absent/Exempt/Incomplete).

The preview shows summary counts first, with expandable changes and skipped/error details. Valid cells remain importable when other cells are invalid. Existing online scores require explicit batch replacement confirmation. Modified labels/metadata, duplicate IDs, unknown students, withdrawn students, and incompatible or archived assignment columns are skipped and reported. Old templates remain usable where original IDs and configuration still match; newly added roster members/assignments are never inferred from display names. Renames in the online system do not break UUID matching.

Confirmation reparses the original uploaded file and reloads current authorized data. A changed preview fingerprint requires another review. The guarded database RPC then rechecks gradebook permissions/status, student eligibility, assignment max/category/status, and expected score version/status/value inside the save transaction. Row/gradebook locks serialize concurrent writes. A race aborts the transaction and requires a fresh preview. Identical repeated imports produce no score writes or redundant score audit entries.

## 5R-E — Verification

- 38 workbook, parsing, validation, matching, preview/confirmation, conflict, and idempotency tests.
- 33 database checks for Quick Add/default initialization, incomplete weights, finalization gate, atomic import, stale score/config/roster rejection, no-op auditing, RLS, anonymous denial, and locked gradebooks.
- Earlier-stage database regressions: 5A (30), 5B (26), 4A (40), 4B (26), and 4C (19).
- Existing Auth tests retained (23), with explicit score pagination beyond the API 1,000-row default; strict TypeScript, ESLint, and optimized production build required.

Browser verification with a real assigned-teacher account remains a user acceptance check; automated tests do not claim a real-user sign-in.

## Database/security notes

Migration: `20261019101641_stage_5r_gradebook_excel.sql`. New RPCs are deliberately authenticated-only and check the active assigned-teacher/Admin permission before writing. SECURITY DEFINER is needed to lock gradebooks and materialize course roster rows that teachers cannot write directly. Each function fixes its search path; anonymous execution is revoked. Trigger-only helpers are not callable by application roles. `score_templates` has RLS with school/offering scoping, SELECT/INSERT only, and no client UPDATE/DELETE access.

Supabase advisory review flags the intentional guarded SECURITY DEFINER RPCs, as it does the existing authorization/save APIs. See [database linter guidance](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable). The existing [leaked-password protection setting](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) is unchanged.

No new grade calculation, submission/approval UI, reports, or result publication is included in 5R.
