# Matchbox Lite — Stage 2 Deployment Record

Status: In progress
Environment: Development only

## Supabase project

- Name: `Matchbox Lite Dev`
- Project reference: `mfsghqbzmlqmndhdrjdg`
- Region: Singapore (`ap-southeast-1`)
- Organization: `OPN inc.`
- Current project cost: USD 0 per month

No production database is connected to this workflow.

## Applied migrations

1. `20260909051151_initial_matchbox_lite_schema`
2. `20260909051418_harden_function_privileges`

The first migration is the locked Stage 1 schema. Live Security Advisor checks
then exposed Supabase-hosted default function grants that were not present in
the local CI environment. The second migration removes direct anonymous access
to every public application function and removes signed-in access to all
trigger-only/internal functions. The seven caller-aware authorization and
workflow functions remain intentionally executable by authenticated users.

## Verified state

- 19 public tables created
- RLS enabled on all 19 public tables
- 34 RLS policies installed
- No public application function executable by `anon`
- No trigger function executable directly by `authenticated`
- Internal result-refresh function not executable directly by `authenticated`
- School `YIMUI` (`โรงเรียนบ้านยี่มุ่ย`) provisioned and active
- Initial email/password account `ng.pisanti@gmail.com` confirmed in Supabase Auth
- Auth profile created and linked to one active `ADMIN` membership for `YIMUI`
- Live authenticated RLS bootstrap check passed: the Admin can see the school and
  the `has_school_role(..., ARRAY['ADMIN'])` check returns true
- No teacher, student, or academic records have been added

## Remaining Stage 2 work

- Validate Admin, Teacher, inactive-member, and cross-school RLS behavior
- Review performance advisories and classify required versus deferred indexes
- Mark Stage 2 complete only after live access tests pass
