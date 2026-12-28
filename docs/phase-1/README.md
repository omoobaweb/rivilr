# Phase 1 — Identity, organisations and project workspace

**Status:** Implemented in code; requires Supabase project configuration and migration application before end-to-end account flows can run.

## Delivered

- Supabase Auth browser/server clients using secure SSR cookies.
- Email/password registration and login, confirmation callback, password-reset email and password update.
- Optional Google OAuth button (Google provider must be enabled in Supabase Auth settings).
- New users receive a personal organisation and owner membership through a database trigger.
- Organisation and project tables with row-level security (RLS).
- Persistent project create/list/rename/archive/restore/delete APIs.
- Owner/member role-aware policies; members can create/update projects, only owners can delete.
- Project-change audit events written by a database trigger.
- Protected workspace and project API routes.
- Real project workspace with server-loaded data, empty/error/responsive states; demo dashboard no longer serves as the root route.
- Setup screen explains missing Supabase configuration instead of showing a fake authenticated workspace.

## Configure Supabase

1. Create a Supabase project.
2. Apply supabase/migrations/202612280001_phase1_identity_workspaces.sql using the Supabase SQL editor or CLI.
3. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in local and deployment environments.
4. In Supabase Auth, set the Site URL and allow-list the callback URLs: http://localhost:3000/auth/callback and your production origin plus /auth/callback.
5. Configure SMTP/email templates for confirmation and password reset. Enable Google provider only if OAuth credentials and redirect URLs are configured.
6. Start the app and test registration, confirmation, login, project CRUD and sign-out.

The public anon/publishable key is designed for browser use when RLS is correctly configured. Do not add a service-role key to any NEXT_PUBLIC variable or commit secrets.

## API

- GET /api/projects?organisation_id=<uuid>
- POST /api/projects with organisation_id, name and optional description.
- PATCH /api/projects/:projectId with name, description and/or status.
- DELETE /api/projects/:projectId.

All operations verify the authenticated user on the server and rely on database RLS for organisation membership and role enforcement.

## Known boundaries

- Email delivery depends on Supabase SMTP configuration and deliverability.
- Google sign-in requires Google OAuth to be enabled in Supabase.
- The initial organisation is created automatically at registration. Member invitation management is not included in this slice.
- Organisation switching and team administration UI are deferred; the first active organisation is selected.
- The old dashboard remains accessible at /prototype for design reference only. Its sample metrics and simulated AI are not production functionality.
- Database migration application and live Supabase end-to-end tests require access to a configured Supabase project; no project credentials are included in this repository.
