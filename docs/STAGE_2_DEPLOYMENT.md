# Matchbox Lite — Stage 2 Deployment Record

Status: Complete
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
3. `20260909090914_optimize_rls_and_foreign_keys`

The first migration is the locked Stage 1 schema. Live Security Advisor checks
then exposed Supabase-hosted default function grants that were not present in
the local CI environment. The second migration removes direct anonymous access
to every public application function and removes signed-in access to all
trigger-only/internal functions. The seven caller-aware authorization and
workflow functions remain intentionally executable by authenticated users.
The third migration adds covering indexes for every reported foreign key and
splits write policies by command, removing duplicate permissive SELECT paths
without changing access rules.

## Verified state

- 19 public tables created
- RLS enabled on all 19 public tables
- 60 command-specific RLS policies installed
- No public application function executable by `anon`
- No trigger function executable directly by `authenticated`
- Internal result-refresh function not executable directly by `authenticated`
- School `YIMUI` (`โรงเรียนบ้านยี่มุ่ย`) provisioned and active
- Initial email/password account `ng.pisanti@gmail.com` confirmed in Supabase Auth
- Auth profile created and linked to one active `ADMIN` membership for `YIMUI`
- Live authenticated RLS bootstrap check passed: the Admin can see the school and
  the `has_school_role(..., ARRAY['ADMIN'])` check returns true
- All 47 live database checks passed: 23 schema/workflow regressions, four
  function-privilege checks, and 20 Admin/Teacher/inactive/non-member/cross-school
  isolation checks
- Test data rolled back cleanly; no test Auth users or schools remain
- All 22 reported unindexed foreign keys resolved
- All 13 reported multiple-permissive-policy warnings resolved
- No teacher, student, or academic records have been added

## Advisor classification

- Seven authenticated `SECURITY DEFINER` findings are accepted. They are the
  explicitly granted caller-aware authorization and workflow functions; each
  derives authorization from `auth.uid()` and anonymous execution is revoked.
- Leaked-password protection is deferred because it is available only on the
  Supabase Pro plan and above. Enable it before production when the project is
  upgraded.
- Unused-index notices are expected on a newly provisioned database. Required
  relationship, workflow, and audit indexes are retained and should be reviewed
  only after representative application traffic exists.

## Completion gate

- All migrations applied successfully to the development project
- Live database tests passed and left no test data
- Hosted security and performance advisories reviewed and classified
- Development school and initial Admin bootstrap verified
- No production environment created or modified
