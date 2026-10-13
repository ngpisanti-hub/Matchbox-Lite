# Stage 4A — Admin Academic Setup

Status: implemented in the development database and application source.

## Scope

Administrators manage seven academic master-data areas through the application:

1. Academic years
2. Terms
3. Grade levels
4. Sections
5. Subjects
6. Teachers
7. Students

Enrollments, course offerings, teacher assignments, rosters, assessments,
scores, calculations, submission, and reporting remain outside Stage 4A.

## Application routes

- `/admin` — setup dashboard with record counts and completion indicator
- `/admin/setup/academic-years`
- `/admin/setup/terms`
- `/admin/setup/grade-levels`
- `/admin/setup/sections`
- `/admin/setup/subjects`
- `/admin/setup/teachers`
- `/admin/setup/students`

Every module uses the same list/form pattern with search, status filters,
sorting, create, edit, and protected deletion of unused accidental records.
Referenced records remain protected by foreign keys and should otherwise be
closed or marked inactive.

## Database additions

- Added a separate `teachers` master table with optional `profile_id`; teacher
  identity remains separate from Supabase Auth identity.
- Added optional `students.gender` limited to `MALE`, `FEMALE`, or `OTHER`.
- Student codes become immutable after creation.
- Term dates must fall within their academic year.
- Sections belong to an academic year and grade level; section codes are unique
  within that year.
- Course offerings cannot combine a term and section from different academic
  years.
- Teacher records use school-scoped RLS: active school members may read them,
  while only school Admins may create, update, or delete.
- A Teacher master record links to at most one profile. Stage 4C allows one
  profile to represent multiple Teacher master records.

## Account-state display

Teacher account state is derived rather than used as authorization data:

- No profile link: no account
- Profile link without Teacher membership: invited/pending activation
- Active Teacher membership: active account
- Inactive Teacher membership: disabled account

Account creation and invitation are implemented in Stage 4C.

## Validation and verification

- Server Actions re-check the Admin role and school context on every mutation.
- Supabase RLS remains the final authorization boundary.
- Database uniqueness, foreign keys, lifecycle checks, and immutable student
  codes protect writes independently from the UI.
- Stage 4A adds 40 hosted pgTAP checks covering Admin CRUD/deactivation,
  year-scoped sections, stable UUID identifiers, validation, anonymous denial,
  Teacher write denial, referenced-record protection, role isolation, and
  cross-school writes.
- ESLint, strict TypeScript, and the optimized Next.js production build pass.

## Stage boundary

Stage 4A prepares master data only. Stage 4B may consume these records to build
enrollments, course offerings, teacher assignments, and rosters.
