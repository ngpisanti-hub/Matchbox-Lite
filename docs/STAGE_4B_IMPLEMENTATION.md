# Stage 4B — Academic Operations

Status: implemented in the development database and application source.

## Scope

Stage 4B turns the Stage 4A master records into operational classes:

1. Annual student enrollment and current section placement
2. Dated section transfers with immutable history
3. Withdrawal and graduation with immutable history
4. Semester course offerings
5. Exactly one primary teacher per offering
6. Live rosters generated from current annual enrollments

Assessments, scores, grade calculations, submissions, reports, attendance, and
multi-teacher assignments are not included.

## Application routes

- `/admin/classes` — operations dashboard
- `/admin/enrollments` — current placement, transfer, close, and history
- `/admin/offerings` — batch-create, edit, archive, and inspect offerings
- `/classes/[offeringId]` — class detail and generated roster
- `/teacher` — assigned offerings only

All mutations are Server Actions that re-check the Admin role and use the
authenticated user's school ID. Teachers have no Stage 4B write action.

## Data integrity

- All relationships use UUID IDs; display codes and names are labels only.
- A student has one current enrollment row per academic year.
- A transfer copies the replaced placement to `enrollment_history` before
  updating the current placement in one database transaction.
- Closing an enrollment records withdrawal or graduation history before the
  current row is closed.
- One offering exists per semester, subject, and section.
- Batch creation combines selected sections with subject–teacher pairs in one
  atomic insert and safely skips combinations that already exist.
- Terms and sections in an offering must belong to the same academic year.
- New assignments require active teacher, subject, and section records and an
  open semester; inactive records remain available to historical rows.
- Foreign keys use restrictive deletion so referenced records cannot be
  accidentally destroyed.

## Authorization and roster behavior

- Admins manage enrollment and offering records for their school.
- Teachers can read only offerings assigned through their linked teacher
  master record and the students generated for those rosters.
- Cross-school access is denied by Row Level Security.
- A roster is not duplicated or manually maintained. It is generated from
  active enrollment rows matching the offering's school, academic year, and
  section, so a dated transfer changes future roster views automatically.

## Verification

- 26 pgTAP checks cover schema, Admin writes, duplicate prevention, academic
  year validation, inactive-teacher rejection, Teacher read-only access,
  transfer history, and cross-school isolation.
- Strict TypeScript, ESLint, and the optimized Next.js build pass.
