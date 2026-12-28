# Phase 1 — Identity, organisations and project workspace

**Status:** Implemented in code; requires Firebase and Neon configuration plus the SQL migration before live account and workspace flows can run.

## Architecture

- **Firebase Authentication:** email/password and Google sign-in, password reset and client identity.
- **Firebase Admin SDK:** verifies ID tokens and issues short-lived, HTTP-only server session cookies.
- **Neon PostgreSQL:** stores user profiles, organisations, memberships, projects and audit events.
- **Server-only database access:** the browser never receives the Neon connection string. Every project query checks the verified Firebase UID against active organisation membership. Only owners can delete projects.

## Delivered

- Firebase browser SDK and Firebase Admin server verification.
- Email/password registration and login, Google popup sign-in and password-reset email.
- Secure five-day HTTP-only session cookie with server-side verification.
- Automatic user profile and personal organisation provisioning at first session creation.
- Neon PostgreSQL schema for users, organisations, memberships, projects and audit events.
- Authenticated project create/list/rename/archive/restore/delete APIs.
- Owner/member role checks in server-side SQL.
- Protected workspace and project API routes.
- Real project workspace with server-loaded data, empty/error/responsive states; demo dashboard remains at /prototype as a visual reference.

## Configure Firebase

1. Create a Firebase project and register a Web app.
2. Enable **Email/Password** and **Google** under Authentication → Sign-in method.
3. Add localhost and production domains under Authentication → Settings → Authorized domains.
4. Copy the Web app API key, Auth domain, Project ID and App ID into the matching NEXT_PUBLIC_FIREBASE_* variables.
5. Create a Firebase service account for the server and configure FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY. Keep these values server-only.

## Configure Neon

1. Create a Neon project and database.
2. Copy its pooled PostgreSQL connection string into DATABASE_URL.
3. Run neon/migrations/202612280001_phase1_identity_workspaces.sql in the Neon SQL Editor.
4. Configure all environment variables in .env.local and your deployment provider.
5. Restart the app and test email signup, Google sign-in, password reset, session persistence, project CRUD and sign-out.

## Environment variables

- NEXT_PUBLIC_FIREBASE_API_KEY
- NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
- NEXT_PUBLIC_FIREBASE_PROJECT_ID
- NEXT_PUBLIC_FIREBASE_APP_ID
- FIREBASE_PROJECT_ID
- FIREBASE_CLIENT_EMAIL
- FIREBASE_PRIVATE_KEY
- DATABASE_URL
- NEXT_PUBLIC_APP_URL

Firebase web settings are intended for browser configuration. Firebase service-account credentials and DATABASE_URL must never use the NEXT_PUBLIC_ prefix or be committed.

## API

- POST /api/auth/session — verifies a Firebase ID token, creates an HTTP-only session and provisions the user's initial workspace records.
- DELETE /api/auth/session — clears the server session cookie.
- GET /api/projects?organisation_id=<uuid>
- POST /api/projects with organisation_id, name and optional description.
- PATCH /api/projects/:projectId with name, description and/or status.
- DELETE /api/projects/:projectId.

Every project endpoint verifies the session cookie and checks active membership in SQL. The database is not exposed directly to browser clients. The Neon role used by the application should have only the permissions required by the application.

## Known boundaries

- Email verification is sent during signup, but the current flow does not block access pending verification.
- Member invitations, organisation switching and team administration UI are deferred.
- The old dashboard remains at /prototype for design reference only. Its sample metrics and simulated AI are not production functionality.
- Live auth/database end-to-end testing requires Firebase and Neon projects; no credentials are included in this repository.
