# Stage 3 — Application Foundation and Authentication

Status: implemented and deployed from the locked Stage 3 decisions.

## Production deployment

- Application: <https://matchbox-lite.vercel.app>
- Vercel project: `matchbox-lite` (`prj_2Olkx8Oemo7Ku5LhepjoSAo2yApl`)
- Verified deployment: `dpl_2xTXLDSWj3G7EXfikN7vSoGKqWNe`
- GitHub baseline: `033b9f7fefd9b60fa76adfc9f172a00778b7a1b9`

The verified deployment contains only browser-safe Supabase configuration. For
future Git-triggered deployments, connect the GitHub repository in Vercel and
store the three documented values in Vercel's Production, Preview, and
Development environment settings.

## Technology baseline

- Next.js 16 App Router with TypeScript and React Server Components
- Tailwind CSS 4
- Supabase PostgreSQL, Auth, and generated database types
- `@supabase/ssr` cookie-based browser/server clients
- Vercel deployment target
- GitHub remains the source of truth

## Authentication rules

- Accounts are provisioned by an Admin; there is no public registration route.
- Users authenticate with email and password through Supabase Auth.
- The root proxy refreshes auth cookies and protects application routes.
- Server authorization verifies the user with Supabase Auth, then resolves the
  active profile, school membership, and roles from PostgreSQL.
- Admin and Teacher access is checked again in each role-specific server route.
- Password recovery uses the configured site URL and Supabase confirmation route.
- No Supabase secret or service-role key is present in the application bundle.

## Route map

| Route | Access | Purpose |
| --- | --- | --- |
| `/login` | Signed out | Email/password login |
| `/forgot-password` | Signed out | Request a password reset |
| `/auth/confirm` | Public callback | Verify Supabase email links |
| `/reset-password` | Recovery session | Set a new password |
| `/dashboard` | Active member | Shared signed-in landing page |
| `/admin` | Admin | Stage 4 administration placeholder |
| `/teacher` | Teacher | Stage 4 grading placeholder |
| `/access-denied` | Public | Inactive or unauthorized account state |

## Environment variables

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser-safe | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe | RLS-protected API access |
| `NEXT_PUBLIC_SITE_URL` | Browser-safe | Auth redirect origin |

Production, Preview, and Development environments must each define these values.
Production must use its final HTTPS origin for `NEXT_PUBLIC_SITE_URL`.

## Security boundary

The proxy is responsible for session continuity and early route redirection. It is
not the final authorization boundary. Server layouts and pages resolve active
database membership and enforce roles, while Supabase RLS remains the database
boundary for every application query.

## Stage boundary

This stage establishes the runtime, authentication, authorization context, shared
application shell, error states, and deployment configuration. Operational school,
class, subject, assessment, and gradebook interfaces remain Stage 4 work.

## Acceptance checks

- ESLint passes.
- TypeScript strict checking passes.
- The Next.js production build passes.
- Signed-out visitors to protected routes are redirected to login.
- Public registration is absent.
- Admin and Teacher navigation is derived from active membership roles.
- No privileged Supabase key is committed.
- The production deployment is READY with no runtime error clusters.
