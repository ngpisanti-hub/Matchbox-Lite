# Matchbox architecture

## Stage 1 baseline

- **Matchbox Lite** — initial, intentionally limited product
- **Supabase Auth** — application identity
- **Supabase PostgreSQL** — system of record, authorization through RLS, grading logic, workflow, and audit history
- **GitHub** — version control, review history, and rollback

The initial schema is committed at
`supabase/migrations/202609080001_initial_matchbox_lite_schema.sql`. The detailed
decisions are recorded in `docs/STAGE_1_ARCHITECTURE.md`, and the table-level
contract is recorded in `docs/DATABASE_SCHEMA.md`.

## Trust boundaries

- Every application table in `public` has RLS enabled.
- Anonymous access is revoked.
- Admin rights are scoped to an active school membership.
- Teacher access requires an active `TEACHER` membership and assignment to the
  course offering; deactivation removes access without rewriting course history.
- Gradebook transitions and special results use controlled database functions.
- Database constraints and triggers preserve invariants even when writes bypass
  the application UI.

## Integrity baseline

- A school can have only one `ACTIVE` academic year and one `ACTIVE` term.
- An offering has one assigned teacher and one gradebook.
- Existing scores prevent an assessment maximum from being reduced below them.
- `MS` requires attendance below 80 percent and attendance cannot later become
  null or reach 80 while `MS` remains set.
- Clearing `R` or `MS` recalculates and restores the numeric grade snapshot.
- Omitting attendance from a special-result call preserves recorded attendance.

## Expansion boundary

Matchbox Lite must keep stable identifiers and versioned database migrations so its data can later support Matchbox Academic and Matchbox Records without rebuilding the foundation.

The Lite schema intentionally excludes curriculum indicators, assessment
weighting, pass/fail schemes, live attendance, student/parent access, and official
record production. Those capabilities must extend this baseline through new
versioned migrations rather than changing committed migration history after
deployment.
