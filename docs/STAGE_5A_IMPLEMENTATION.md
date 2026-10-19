# Stage 5A — Assessment Setup

Status: implemented. Stage 5R supersedes the activation weight gate and required-date rules below: weights gate finalization only, dates are optional, and weights remain configurable after scores. See [Stage 5R](STAGE_5R_IMPLEMENTATION.md).

## Scope

Stage 5A lets an assigned teacher or Admin prepare an offering for future
score entry:

1. Create and maintain weighted assessment categories
2. Require active category weights to total exactly 100% before activation
3. Create dated assessments with a category, title, positive maximum score,
   and stable display order
4. Move assessments up or down
5. Move assessments through `DRAFT → ACTIVE → ARCHIVED`
6. Show a simple readiness summary on one Assessment Setup page

Score entry, score calculations, gradebook submission and locking, curriculum,
attendance, and reports are not included.

## Application route

- `/classes/[offeringId]/assessments` — category and assessment setup

The class detail page links to the setup page. Mutations are Server Actions
that require an authenticated school context; database Row Level Security is
the final authorization boundary.

## Authorization

- Admins can configure assessment setup for offerings in their school.
- Teachers can configure only offerings assigned to their linked teacher
  record.
- Setup is editable only while the gradebook is `DRAFT` or
  `CORRECTION_REQUESTED`.
- Unassigned teachers and users from other schools cannot read or change the
  setup.

## Data integrity and lifecycle

- Relationships use UUID IDs; names are display labels only.
- Category weights are positive percentages no greater than 100.
- An assessment date must be inside the offering semester.
- New assessments always start as `DRAFT`.
- Activation requires active category weights to total exactly 100%.
- Lifecycle transitions are forward-only: `DRAFT → ACTIVE → ARCHIVED`.
- Archived assessments are immutable.
- A category referenced by assessments cannot be deleted, and a category with
  active assessments cannot be archived.
- After scores exist, category weights, assessment categories, and maximum
  scores cannot be changed.
- Existing restrictive foreign keys prevent referenced setup records from
  being accidentally destroyed.

## Verification

- 30 pgTAP checks cover schema constraints, lifecycle rules, readiness,
  assigned-teacher and Admin writes, unassigned-teacher denial, cross-school
  isolation, score-dependent immutability, and foreign-key protection.
- Strict TypeScript, ESLint, and the optimized Next.js build are required
  before release.
