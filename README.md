# Matchbox

Matchbox Lite is the first stage of the Matchbox academic system. It uses Next.js, TypeScript, Tailwind CSS, Supabase, and Vercel, with room for future expansion into Matchbox Academic and Matchbox Records.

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

Stage 2 is complete. The development Supabase environment, applied migrations,
live security tests, bootstrap state, and advisor decisions are documented in
`docs/STAGE_2_DEPLOYMENT.md`. Future database changes must use new versioned
migrations rather than rewriting the applied migration history.

Stage 3 is implemented. The application now includes the shared Thai-first shell,
Supabase email/password authentication, secure server-side session refresh,
role-aware Admin and Teacher routes, password recovery, and deployment-ready
configuration. See `docs/STAGE_3_IMPLEMENTATION.md`.

## Local setup

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local`.
3. Add the project URL, publishable key, and local site URL.
4. Run `npm run dev`.

Never commit `.env.local`, a Supabase secret key, or a service-role key.

## Verification

```bash
npm run lint
npm run typecheck
npm run build
```
