# Matchbox

Matchbox Lite is the first stage of the Matchbox academic system. The repository is prepared for a Supabase-hosted PostgreSQL database and future expansion into Matchbox Academic and Matchbox Records.

## Repository layout

- `src/` — application source
- `tests/` — automated tests
- `docs/` — architecture and decision records
- `supabase/migrations/` — versioned PostgreSQL schema changes
- `supabase/seed/` — development seed data

## Current stage

Stage 0 product rules and Stage 1 architecture/database schema are locked. Stage 1 artifacts are available in:

- `docs/STAGE_1_ARCHITECTURE.md`
- `docs/DATABASE_SCHEMA.md`
- `supabase/migrations/202609080001_initial_matchbox_lite_schema.sql`
- `tests/schema/STAGE_1_TEST_PLAN.md`
- `docs/STAGE_1_LOCK.md`

Stage 2 will create the development Supabase environment and execute the locked
baseline migration. After its first deployment, corrections must be introduced
through new versioned migrations rather than rewriting the initial migration.

Stage 2 is now in progress. The development Supabase project and live deployment
state are documented in `docs/STAGE_2_DEPLOYMENT.md`.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Add the URL and anon key from the Supabase project settings.
3. Never commit `.env.local` or a Supabase service-role key.

Application framework and deployment platform will be selected during the Matchbox Lite implementation stage.
