# Stage 1 Schema Test Plan

Run these tests against a disposable Supabase project before applying the migration to production.

## Structural tests

- Migration applies successfully to an empty project and rolls back on any error.
- Every public table has RLS enabled.
- Anonymous users cannot read or mutate any Matchbox table or view.
- All cross-school composite foreign keys reject mismatched records.
- One annual enrollment per student and academic year is enforced.
- One course offering per semester, subject and section is enforced.
- One score per assessment and course enrollment is enforced.
- Only one academic year and one term per school can be `ACTIVE`.

## Authorization tests

- Admin can manage only their school.
- Teacher can read and edit only assigned course offerings.
- Teacher cannot see students who are not enrolled in an assigned course.
- Teacher cannot edit master data, gradebook state, status history, or audit events directly.
- An account holding both Admin and Teacher memberships receives both intended capabilities.
- The final active Admin membership cannot be removed or deactivated.
- Deactivating a Teacher membership immediately removes access to assigned offerings, enrollments, students and gradebook data.

## Score tests

- Negative scores fail.
- Scores greater than the assessment maximum fail.
- Reducing an assessment maximum below an existing score fails.
- Missing scores contribute zero.
- Teacher-defined assessment maxima normalize correctly to 100.
- Boundary values produce grades 0, 1, 1.5, 2, 2.5, 3, 3.5 and 4 correctly.
- Normalized scores retain two decimal places.
- `MS` fails when attendance is null or at least 80 percent.
- `MS` succeeds only below 80 percent.
- `R` and `MS` suppress the displayed numeric grade without deleting the numeric snapshot.
- Clearing `R` or `MS` recalculates and restores the numeric grade.
- Omitting attendance while changing a special result preserves the recorded value.
- Attendance cannot become null or reach 80 percent while `MS` remains set.

## Workflow tests

- New course offering creates one `DRAFT` gradebook.
- Teacher can submit `DRAFT` and `CORRECTION_REQUESTED` gradebooks.
- Admin can request correction only from `SUBMITTED`, with a note.
- Admin can finalize only from `SUBMITTED`.
- Admin can lock only from `FINALIZED`.
- Admin can unlock `LOCKED` to `CORRECTION_REQUESTED`, with a note.
- Assessment, score, attendance and special-result changes fail outside editable states.
- Each valid transition creates a status-history row.
- Each critical mutation creates an audit event.
- Client roles cannot update or delete audit events.
