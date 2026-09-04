# Matchbox architecture

## Current direction

- **Matchbox Lite** — initial, intentionally limited product
- **Supabase** — managed PostgreSQL database, authentication, and storage when needed
- **GitHub** — version control, review history, and rollback

## Expansion boundary

Matchbox Lite must keep stable identifiers and versioned database migrations so its data can later support Matchbox Academic and Matchbox Records without rebuilding the foundation.

No production schema has been committed yet. Database tables, access policies, and roles will be designed and approved before the first migration.
