# Stage 4C — Account Management

Stage 4C adds school-scoped account administration to the established Stage 3
shell. Admins no longer need the Supabase Dashboard for routine user setup.

## Admin workflow

- Invite a new email address and send a secure password-setup link.
- Link an existing Supabase Auth identity to the school when the email already
  exists outside that school.
- Assign ADMIN, TEACHER, or both roles to one stable Auth user ID.
- Link one account to multiple Teacher master records.
- Keep ADMIN-only accounts without a Teacher record.
- Edit display name and login email without changing the account ID.
- Resend a pending invitation or send a password-reset email.
- Disable and reactivate an account without deleting memberships, teacher
  identity, offering history, or audit evidence.
- Review recent account-administration events.

Users can change their own password from `/account/password`. Passwords remain
inside Supabase Auth: Matchbox never reads, stores, displays, or assigns them.

## Email link configuration

Production Supabase Auth must use `https://matchbox-lite.vercel.app` as Site URL
and allow `https://matchbox-lite.vercel.app/auth/confirm?next=/reset-password`.
The application supports the unmodified Supabase email templates, including
Free-plan projects where template editing is unavailable. Code and token-hash
links are verified on the server; default links carrying session tokens in the
URL fragment pass through `/auth/callback`, which clears tokens from browser
history, establishes auth cookies, verifies the user, and opens password setup.
Expired, reused, incomplete, or rejected links show the invalid-link message and
require a fresh email. They never fall back to the browser's existing login.

Resending a pending invitation uses the Auth Admin invitation API with the
existing email. It preserves the account UUID and school/teacher relationships.
Confirmed accounts use password reset rather than re-invitation.

## Security boundaries

- The `account-admin` Edge Function requires a valid user JWT and independently
  verifies an active ADMIN membership for the requested school.
- Auth Admin APIs and the secret key exist only inside the Edge Function.
- `apply_account_configuration` is executable only by `service_role`; it
  transactionally updates profiles, roles, teacher links, and audit history.
- RLS immediately blocks a disabled membership even while an older access token
  still exists. Supabase Auth is also banned/unbanned with compensation if the
  database transaction fails.
- The existing last-active-ADMIN trigger prevents a school from losing its final
  administrator.
- Teachers cannot call the privileged RPC or read account audit history.

## Identity and history

All relationships use UUIDs. Display names, teacher codes, and email addresses
may change without changing the referenced identity. Account deletion is not an
Admin workflow; disable is the safe lifecycle action.

## Verification

`stage_4c_account_management_test.sql` covers dual roles, multi-teacher links,
ADMIN-only accounts, link conflicts, audit isolation, immediate disabled-user
RLS denial, stable IDs, service-only RPC access, and last-ADMIN protection. The
Stage 4A regression test now verifies the intentional multi-teacher link model.
`node --experimental-strip-types --test tests/email-link.test.mjs` covers default
invitation and recovery callbacks, token cleanup, verified identity, invalid
links, and unsafe redirect destinations.
