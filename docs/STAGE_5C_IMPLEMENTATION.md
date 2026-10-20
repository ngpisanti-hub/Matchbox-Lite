# Stage 5C — Grading policy and Final Results review

Implementation combines the approved 5C-A, 5C-B and 5C-C scopes. Stage 5R is accepted and closed. Stage 5C awaits signed-in user acceptance after release.

## Admin → Settings → Grading Policy

Route: `/admin/settings/grading-policy`.

Each academic year receives an immutable policy version 1 with actual final-score rounding **OFF**. Admins may enable ROUND_HALF_UP at 0, 1 or 2 decimal places. Rounding applies once to the final calculated score, before standard grade classification. Boundaries remain 50/55/60/65/70/75/80 on the 0–100 scale; scores below 50 receive grade 0. There is no teacher policy configuration or editable boundary table.

Every policy change is previewed. The preview lists affected scores/grades and counts frozen courses that retain their saved results. A used policy requires explicit confirmation. Confirmation locks the year and its gradebooks, recalculates the preview fingerprint, and rejects stale previews. A new version is inserted; previous/new settings, actor and timestamp are recorded in the existing Admin audit trail. Policy records cannot be updated or deleted directly. Reconfirming unchanged settings creates no redundant version.

## Authoritative calculation engine

PostgreSQL computes each active category as earned points divided by applicable maximum, multiplied by category weight. Category contributions are summed. Exempt removes the assessment's earned/maximum contribution for that student. Category weights are never redistributed automatically.

The final implementation accumulates category fractions as exact integer numerator/denominator pairs, reducing by GCD between categories. No intermediate decimal rounding occurs. Unrounded grade comparisons use the exact fraction. ROUND_HALF_UP uses integer arithmetic before classification. This avoids errors such as `1/3 × 60 + 40` slipping below the exact grade-2 boundary of 60. Decimal representations and the exact fraction are retained with snapshots.

Blank, Missing, Absent and Incomplete cells contribute zero **for provisional review only**. Original score values/statuses remain unchanged. Unresolved cells block readiness. Active category weights must total exactly 100%; empty weighted categories and all-exempt student categories require resolution. An empty gradebook clearly shows no results yet. Archived assignments/categories are excluded.

Online entry and Excel imports feed the same stored score records. Review and the compatibility calculation view use this one engine; there is no separate JavaScript or Excel grading formula.

## Teacher Final Results review

Route: `/classes/[offeringId]/results`, linked from the gradebook.

Assigned teachers and their school's Admin see student, raw score, score used for classification, grade, unresolved count and readiness. Provisional grades are explicitly labeled. Filtering shows students needing review. Expandable details show category totals, warnings and full calculation values. Main table display is limited to six decimals; display formatting never changes classification. Existing ร/มส overrides retain precedence and their original database rules. No new attendance automation or special-result editing workflow is introduced.

## Historical protection

Submitted, finalized and locked gradebooks display saved result snapshots instead of the latest policy calculation. New policy versions do not update their scores, grades or policy references. Existing pre-5C snapshots remain untouched; unavailable raw/policy metadata is not invented.

The existing internal refresh stores raw score, final score, policy UUID/version/settings and calculation inputs when editable. Existing submission APIs now reject unready results. Finalization retains submitted calculations instead of recomputing under a newer policy. This is backend integration with the existing lifecycle, not new Stage 6 submission/approval/locking UI.

## Verification

- 78 Stage 5C database checks: weighted totals, recurring fractions, thresholds, all rounding precisions, Exempt/unresolved behavior, empty setups, readiness, policy confirmation, stale changes, versioning, audit, frozen snapshots and authorization.
- 221 prior-stage database regressions (Stage 1, 2, 4A/B/C, 5A/B/R); total **299 database checks**.
- 17 Stage 5C action/render tests plus 61 existing Auth/Excel tests; total **78 automated tests**.
- Strict TypeScript, ESLint and optimized Next.js production build.
- Older regression fixtures now include the teacher/enrollment/category fields required by later stages and ready synthetic scores before testing submitted-state permissions. Original security and integrity assertions are retained.
- Tests use synthetic fixtures and roll back; they do not change real student scores or finalize real gradebooks.

## Migrations and security

- `20261020103504_stage_5c_grading_results.sql`
- `20261020104033_stage_5c_exact_weighted_precision.sql`

Calculation helpers live in the unexposed `app_private` schema with no application-role access. New public RPCs are authenticated-only wrappers with explicit Admin or assigned-course checks, fixed search paths and revoked anonymous execution. The policy table has RLS and SELECT-only application access. Trigger helpers are not callable by application roles.

Supabase's advisory review flags the deliberately guarded public SECURITY DEFINER wrappers, as it does existing authorization/workflow APIs; see [linter guidance](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable). The existing Auth leaked-password protection setting is unchanged.

No report/export module, student publication, attendance integration, annual consolidation, or Stage 6 UI is included.
