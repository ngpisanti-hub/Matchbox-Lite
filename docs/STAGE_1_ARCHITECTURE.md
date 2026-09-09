# Matchbox Lite — Stage 1 Architecture

Status: Locked — 9 September 2026
Stage: Architecture and database schema design

## 1. Architectural goal

Matchbox Lite is a focused school gradebook. It provides a stable foundation for later Matchbox Academic and Matchbox Records modules without implementing those modules early.

The application uses Supabase for PostgreSQL, authentication, and database authorization. Application code may use a browser client for ordinary reads and carefully scoped writes, while important workflow transitions remain database functions so they cannot be bypassed by UI code.

## 2. System boundary

### Included in Lite

- Admin configuration of academic years, semesters, grade levels, sections, students, annual enrollment, subjects, and class offerings
- Exactly one assigned teacher per class offering
- Teacher management of categories, assessments, and student scores for assigned classes
- Teacher-defined assessment maximum scores
- Automatic normalization of accumulated scores to 100
- Numeric grade calculation on the approved 0–4 scale
- Teacher submission, Admin correction request, Admin finalization, Admin lock, and Admin unlock
- Manual special results `ร` and `มส`, with `มส` requiring attendance below 80 percent
- Gradebook summary export support at the application layer
- Business workflow history and technical audit history

### Excluded from Lite

- Curriculum standards, indicators, curriculum planning, and lesson planning
- Weighted-category or ratio wizards
- Pass/fail grading (`ผ`/`มผ`)
- Live attendance integration or a complete attendance module
- Student and parent portals
- Official transcript, ปพ.5, ปพ.6, or permanent academic-record production
- Cross-school tenancy administration
- Automated integrations with other school systems

These exclusions belong to Matchbox Academic or Matchbox Records unless a later stage explicitly changes the boundary.

## 3. Logical architecture

```mermaid
flowchart TD
    UI["Web application"] --> AUTH["Supabase Auth"]
    UI --> API["Supabase Data API / RPC"]
    API --> RLS["PostgreSQL RLS"]
    RLS --> CORE["Academic and gradebook tables"]
    API --> WF["Workflow functions"]
    WF --> CORE
    CORE --> AUDIT["Status history and audit log"]
```

### Responsibility split

| Layer | Responsibility |
|---|---|
| Web application | Thai-first interface, input validation, workflow guidance, reports and exports |
| Supabase Auth | Account identity and sessions |
| PostgreSQL RLS | School membership, Admin/Teacher access, assigned-class boundaries |
| Core tables | Academic structure, assessments, scores, gradebook state and final snapshots |
| Database functions | Calculation refresh and valid gradebook state transitions |
| Audit tables | Human-readable workflow history plus immutable technical changes |

## 4. Access model

### Admin

- Manages school and academic master data
- Creates class offerings and assigns teachers
- Reviews submitted gradebooks
- Requests corrections, finalizes, locks and unlocks
- Reads audit history
- Must unlock a locked gradebook before changing assessments, scores, attendance percentages, or results

### Teacher

- Reads assigned class, subject, section and enrolled-student data
- Manages categories, assessments and scores only for assigned class offerings
- Edits only while the gradebook is `DRAFT` or `CORRECTION_REQUESTED`
- Submits a gradebook for review
- Cannot finalize, lock, unlock, or read the technical audit log

One account may hold both Admin and Teacher memberships. Roles therefore use membership rows rather than a single role column on the user profile.

## 5. Gradebook lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SUBMITTED: Teacher submits
    CORRECTION_REQUESTED --> SUBMITTED: Teacher resubmits
    SUBMITTED --> CORRECTION_REQUESTED: Admin requests correction
    SUBMITTED --> FINALIZED: Admin approves
    FINALIZED --> LOCKED: Admin locks
    LOCKED --> CORRECTION_REQUESTED: Admin unlocks for revision
```

Rules:

- Calculation snapshots refresh on submission and finalization.
- Missing assessment scores contribute zero.
- Locked gradebooks reject score and assessment changes until Admin unlocks them.
- A correction request and an unlock-for-revision require a note.
- Every transition is appended to `gradebook_status_history`.

## 6. Grade calculation

For each active course enrollment:

`normalized_score = earned_score / available_score × 100`

- `earned_score` is the sum of entered scores; missing scores contribute zero.
- `available_score` is the sum of active assessment maximum scores.
- Scores cannot be negative or exceed the assessment maximum.
- The stored normalized score retains two decimal places and is not rounded to a whole number.

| Normalized score | Grade |
|---:|---:|
| 80.00–100.00 | 4 |
| 75.00–79.99 | 3.5 |
| 70.00–74.99 | 3 |
| 65.00–69.99 | 2.5 |
| 60.00–64.99 | 2 |
| 55.00–59.99 | 1.5 |
| 50.00–54.99 | 1 |
| Below 50.00 | 0 |

Special result `ร` or `มส` replaces the displayed numeric grade but preserves the numeric calculation for audit and later correction. `มส` is valid only when the manually recorded subject attendance is below 80 percent. The database revalidates this rule when either the result or attendance changes. Clearing a special result recalculates and restores the current numeric grade; omitting attendance from the special-result command leaves existing attendance unchanged.

## 7. Data integrity strategy

- UUID primary keys never depend on row position.
- Every operational row carries `school_id` for authorization and efficient RLS checks.
- Composite foreign keys prevent parent and child records from crossing schools or class offerings.
- Academic and grading records are archived or status-changed instead of casually deleted.
- Final results are stored snapshots, while draft calculations are exposed through a view.
- Important mutations write an immutable JSONB audit event.

## 8. Stage 1 outputs

- Relational entity model: `DATABASE_SCHEMA.md`
- Initial executable migration: `supabase/migrations/202609080001_initial_matchbox_lite_schema.sql`
- RLS and workflow transition foundation
- Clear extension points for Academic and Records without adding their features

## 9. Deferred implementation decisions

These belong to later stages and do not block the schema:

- Frontend framework and visual design system
- Login method selection
- Report/PDF layout
- Bulk import file format and mapping interface
- Supabase project region and production environment configuration

## 10. Deployment prerequisite

The first school and first Admin membership must be provisioned through a trusted server or Supabase SQL migration. Client-side self-promotion is intentionally impossible. After bootstrap, Admins may manage memberships within their own school, and the database prevents removal of the final active Admin.

## 11. Supabase references

- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Securing the Data API](https://supabase.com/docs/guides/api/securing-your-api)
- [Managing user data](https://supabase.com/docs/guides/auth/managing-user-data)
- [Database functions](https://supabase.com/docs/guides/database/functions)
- [Database migrations](https://supabase.com/docs/guides/deployment/database-migrations)
