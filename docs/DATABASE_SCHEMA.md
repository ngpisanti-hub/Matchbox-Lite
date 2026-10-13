# Matchbox Lite — Database Schema

## Entity model

```mermaid
erDiagram
    SCHOOLS ||--o{ SCHOOL_MEMBERSHIPS : has
    PROFILES ||--o{ SCHOOL_MEMBERSHIPS : receives
    SCHOOLS ||--o{ ACADEMIC_YEARS : owns
    ACADEMIC_YEARS ||--o{ TERMS : contains
    SCHOOLS ||--o{ GRADE_LEVELS : defines
    GRADE_LEVELS ||--o{ SECTIONS : groups
    ACADEMIC_YEARS ||--o{ SECTIONS : scopes
    SCHOOLS ||--o{ STUDENTS : enrolls
    STUDENTS ||--o{ ENROLLMENTS : has
    ACADEMIC_YEARS ||--o{ ENROLLMENTS : scopes
    SECTIONS ||--o{ ENROLLMENTS : places
    SCHOOLS ||--o{ SUBJECTS : offers
    TERMS ||--o{ COURSE_OFFERINGS : schedules
    SUBJECTS ||--o{ COURSE_OFFERINGS : identifies
    SECTIONS ||--o{ COURSE_OFFERINGS : receives
    COURSE_OFFERINGS ||--|| GRADEBOOKS : owns
    COURSE_OFFERINGS ||--o{ COURSE_ENROLLMENTS : includes
    ENROLLMENTS ||--o{ COURSE_ENROLLMENTS : joins
    COURSE_OFFERINGS ||--o{ ASSESSMENT_CATEGORIES : groups
    COURSE_OFFERINGS ||--o{ ASSESSMENTS : defines
    ASSESSMENT_CATEGORIES ||--o{ ASSESSMENTS : classifies
    ASSESSMENTS ||--o{ STUDENT_SCORES : receives
    COURSE_ENROLLMENTS ||--o{ STUDENT_SCORES : earns
    COURSE_ENROLLMENTS ||--o| FINAL_RESULTS : produces
    GRADEBOOKS ||--o{ GRADEBOOK_STATUS_HISTORY : records
```

## Table groups

### Identity and authorization

| Table | Purpose |
|---|---|
| `profiles` | Application-safe profile linked one-to-one with `auth.users` |
| `schools` | School boundary; Lite operates one school but keeps an explicit boundary |
| `school_memberships` | Many-to-many account roles, allowing Admin and Teacher on one account |

### Academic master data

| Table | Purpose |
|---|---|
| `academic_years` | School years with planned/active/closed lifecycle |
| `terms` | Semesters within an academic year |
| `grade_levels` | Ordered grade-level master data |
| `sections` | Year-scoped homeroom/class sections under a grade level |
| `students` | Student identity within the school |
| `enrollments` | Student placement in one section for one academic year |
| `subjects` | Numeric-graded subject master data |
| `teachers` | Teacher master identity with an optional Auth profile link |
| `course_offerings` | One subject taught to one section in one semester by one teacher |
| `course_enrollments` | Students participating in a specific course offering |

### Assessment and results

| Table | Purpose |
|---|---|
| `assessment_categories` | Optional organizational labels; not weighting rules |
| `assessments` | Teacher-defined scoring items and maximum scores |
| `student_scores` | One score or explicit missing status per student per assessment |
| `gradebooks` | Course-level workflow state |
| `final_results` | Submission/finalization snapshot of normalized score and grade |
| `gradebook_status_history` | Human-readable append-only workflow transitions |
| `audit_events` | Technical immutable old/new row evidence |
| `account_admin_events` | Admin-only history of invitations, role/link changes, disable/enable, and recovery emails |

## Important cardinalities and constraints

- A student has at most one annual enrollment per academic year.
- A section belongs to exactly one academic year and one grade level; its code is unique within that year.
- A student code is permanent after the student record is created.
- A Teacher master record may exist without a login account; one Auth profile may link to multiple Teacher records.
- One account may hold ADMIN and TEACHER simultaneously; an ADMIN account does not require a Teacher record.
- A course offering is unique by semester, section and subject.
- A course offering has exactly one assigned teacher in Lite.
- A course enrollment must use an annual enrollment from the offering's section and academic year.
- An assessment belongs to one course offering and may optionally belong to one category from that offering.
- A student has at most one score record per assessment.
- A score is zero or greater and cannot exceed the assessment maximum.
- An assessment maximum cannot be reduced below an existing student score.
- Each school has at most one `ACTIVE` academic year and one `ACTIVE` term.
- A deactivated Teacher membership immediately removes course and student access.
- `MS` and attendance remain mutually valid after either record changes; clearing a special result recalculates the numeric grade.
- A course enrollment has at most one final result snapshot.

## Deliberate extension points

| Future module | Extension path |
|---|---|
| Matchbox Academic | Add curriculum versions, standards, indicators, units, lesson plans and assessment-indicator links |
| Weighted grade wizard | Add versioned calculation schemes and category weights without altering raw scores |
| Pass/fail grading | Extend subject grading schemes and result types through a migration |
| Attendance integration | Replace/manual-sync `attendance_percentage` using attendance events while retaining the result rule |
| Matchbox Records | Add official-record snapshots and issuance workflows referencing finalized Matchbox results |
| Co-teaching | Replace the single `teacher_user_id` with an offering-teacher join table in a controlled migration |

## Security boundary

- RLS is enabled on every public table.
- Anonymous access receives no table privileges.
- Teachers see student records only through assigned course enrollments.
- Admin access is restricted to the Admin's school membership.
- Workflow functions use `SECURITY DEFINER` only where state-transition authority is required and use an empty `search_path`.
- Audit events can be selected by Admin but cannot be inserted, edited or deleted through the client API.
