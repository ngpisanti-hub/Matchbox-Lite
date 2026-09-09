# Matchbox Lite — Stage 1 Lock Record

Status: Locked
Locked on: 9 September 2026
Scope: Architecture and PostgreSQL/Supabase schema design

## Lock decision

Stage 1 is approved as the implementation baseline for Matchbox Lite. The
architecture, relational schema, authorization model, grade calculation rules,
gradebook lifecycle, integrity constraints, and audit strategy recorded in the
Stage 1 artifacts are binding for Stage 2.

## Verified baseline

- Stage 0 product boundaries remain intact.
- All seven required Stage 1 review corrections are incorporated.
- The initial migration applies successfully to a fresh local Supabase database.
- Database function linting passes.
- All 23 pgTAP regression checks pass.
- GitHub Actions run `34305151788` completed successfully.
- Published review-resolution commit: `8e1461021f35d98a2cf090f38d83c39cee5a9eaa`.

## Locked artifacts

- `docs/STAGE_1_ARCHITECTURE.md`
- `docs/ARCHITECTURE.md`
- `docs/DATABASE_SCHEMA.md`
- `supabase/migrations/202609080001_initial_matchbox_lite_schema.sql`
- `supabase/tests/database/stage_1_review_regression_test.sql`
- `tests/schema/STAGE_1_TEST_PLAN.md`
- `.github/workflows/database-tests.yml`

## Change control

Before the initial migration is deployed, a newly discovered critical defect may
be corrected only through an explicit Stage 1 unlock decision. After deployment,
the initial migration is immutable: every correction or extension must use a new
versioned migration and corresponding regression tests.

Deferred Lite implementation choices remain deferred. Features assigned to
Matchbox Academic or Matchbox Records do not enter Stage 2 without an explicit
scope-change decision.

## Next stage

Stage 2 provisions the development Supabase project, configures local project
linkage and secrets safely, executes the locked migration, provisions the first
school and Admin membership through a trusted path, and validates RLS with real
authenticated test users.
