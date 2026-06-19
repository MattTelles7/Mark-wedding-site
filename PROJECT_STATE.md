# Project State

## Agent Handoff Summary

- **Read first**: `RULES.md` and this file are authoritative. Repository files
  and current Git/GitHub state override stale chat memory or prior AI summaries.
- **Stack**: Next.js App Router, TypeScript, Node.js 22, PostgreSQL 17 through
  `pg`, Docker Compose, and the persistent `postgres_data` named volume.
- **Branches**: `develop` is active integration; `main` is manual release only.
  Completed feature/fix/chore branches must be merged through passing PRs and
  deleted locally and remotely.
- **Deployment/data**: the test VM is expected at `192.168.50.194:3000`.
  PostgreSQL data must never be reset, truncated, replaced, or removed. Never
  run `docker compose down -v`.
- **Current focus**: security hardening is implemented in the application and
  project workflow. Admin mutations now use centralized session +
  origin/Fetch-Metadata checks; SQL injection, session, header, upload, and
  logging regressions are covered. The next deployment task is validating these
  controls together with the existing robust `.xlsx` import on the test VM.
- **Import safety**: import is admin-only, in-memory, transactional, add-only,
  duplicate-aware, and unable to update or delete existing records.
- **Recent work**: parameterized-SQL audit and scan, admin CSRF/origin guards,
  strict admin cookies, CSP/HSTS controls, safe security logging, hardened XLSX
  limits, dependency auditing/Dependabot, and a required PR security checklist.
- **Validation**: generated-template upload, independently generated workbook
  parsing, namespace-prefixed `workbook.xml`, malformed binary handling,
  readable-workbook format errors, formatting, lint, type checking,
  PostgreSQL-backed import and duplicate re-upload tests, production build, and
  deployment-script syntax.
- **Pending**: deploy the merged security and parser changes to the test VM;
  verify admin login/mutations, blocked cross-site requests, report-only CSP,
  security headers, template re-upload, populated import, duplicate re-upload,
  unchanged existing data, and restart/rebuild persistence. On June 12, 2026,
  SSH to `192.168.50.194` timed out through the current VPN route.
- **Commands**: `npm run format`, `npm run lint`, `npm run typecheck`,
  `npm test`, `npm run build`, `bash -n install.sh update.sh`,
  `npm run security:check`,
  `docker compose up -d --build`, and
  `curl http://localhost:3000/api/health`.

## Current Status

- `develop` is the active integration branch.
- PostgreSQL is the sole active database; no SQLite runtime or application data
  path remains.
- All database calls are async.
- Admin-only `.xlsx` bulk import for households and invited guests is available
  from the dashboard.
- SheetJS reads uploaded XLSX files so namespace-prefixed and other valid
  external-writer workbooks do not depend on ExcelJS parser compatibility.
  ExcelJS remains only for styled template generation.
- Upload-stage diagnostics identify the reader and distinguish unreadable files
  from readable workbooks with bad structure.
- Admin state changes require a signed admin session plus a trusted
  `Origin`/`Host` and acceptable Fetch Metadata through one centralized guard.
- Admin cookies use `sameSite: strict`; insecure production-cookie
  configuration emits a security warning without breaking isolated HTTP test
  VMs.
- CSP defaults to report-only. Enforced CSP and HSTS are explicit build-time
  deployment settings.
- SQL query call sites are scanned for interpolation, and PostgreSQL-backed
  tests cover malicious public search, admin field/filter, and import values.
- XLSX uploads enforce byte, sheet, row, column, cell-length, and formula
  restrictions before import planning.
- CI runs the SQL scan and high-severity npm audit. Dependabot covers npm and
  GitHub Actions.
- New XLSX templates use five human-readable columns and group people by last
  name. The previous seven-column workbook remains accepted for compatibility.
- All public pages remain unchanged in design.
- Reception and ceremony details are confirmed and displayed correctly.
- Registry section is permanently removed.
- Favicon and Apple touch icon are in place.

## Last Completed Feature

Security hardening: centralized admin auth/origin guards, SQL injection
regression coverage and scanning, CSP/HSTS controls, strict session cookies,
hardened XLSX validation, safe security logging, dependency checks, and
mandatory security review documentation.

## Database

- **Database engine**: PostgreSQL 17 (in Docker Compose)
- **Connection**: `DATABASE_URL` environment variable (required)
- **Volume**: Docker named volume `postgres_data` (never delete)
- **Migrations**: `lib/migrate.ts` — forward-only, idempotent, tracked by name in
  `migrations` table
- **Migration 001**: Creates `settings`, `households`, and `invited_guests`
  tables
- No startup migration drops or truncates application tables. Existing
  installations may retain historical migration records that are no longer in
  the active migration list.

## Known Missing Content

All ceremony and reception details are confirmed and displayed. No content is
intentionally hidden or placeholder. The only remaining pre-launch work is using
the admin bulk import to load the real invitation household/guest list and
completing VM validation.

## Pending Validation

- Deploy the latest merged `develop` to the Debian test VM once
  `192.168.50.194` is reachable.
- Verify postgres container healthy (`docker compose ps`).
- Verify `/api/health` returns `{ status: "ok", database: "ok" }`.
- Verify admin login works with configured `ADMIN_PASSWORD`.
- Verify same-origin admin mutations work and a fake cross-site Origin is
  rejected.
- Inspect response headers for CSP, frame protection, content-type protection,
  referrer policy, and permissions policy.
- Verify household creation, guest management, public RSVP flow.
- Verify the downloaded XLSX template can be uploaded and previewed.
- Verify a populated XLSX previews/imports and a second upload skips duplicates.
- Verify existing household contacts, guest notes/statuses, households, and
  guests remain unchanged by import.
- Confirm failed XLSX parsing logs filename, size, MIME type, parse stage,
  `reader: sheetjs`, and the underlying parser error without logging
  spreadsheet contents.
- Confirm Postgres data survives `docker compose restart app`.
- Confirm Postgres data survives `docker compose up -d --build`.
- Import the real invitation household and guest list.
- Confirm household and invited-person data persists through a VM reboot.
- Test a branch-aware fresh install on a clean Ubuntu or Debian VM.

## Deployment Assumptions

- One Ubuntu or Debian VM
- Install path: `/opt/wedding-rsvp`
- App port: `3000`
- Cloudflare and TLS handled outside the app
- Postgres data stored in Docker named volume: `postgres_data`
- `develop` is used for active VM testing.
- `main` is updated only by a manual project-owner release decision.
- Completed feature, fix, and chore branches are merged into `develop` through
  passing pull requests and then deleted locally and remotely.
- Re-running `install.sh --branch develop|main` installs or safely updates.
- `update.sh` defaults to the current branch and accepts the same branch flag.
- Existing `.env` is preserved. Postgres env vars are generated if missing.
- Fresh installs generate `POSTGRES_PASSWORD`, `DATABASE_URL`, and print a
  generated `ADMIN_PASSWORD` once; updates do not replace existing credentials.
- `SESSION_COOKIE_SECURE=false` supports isolated HTTP testing. Public HTTPS
  deployments must set it to `true`.

## Important Commands

```bash
npm run dev
npm run format
npm run lint
npm run typecheck
npm test
npm run build
npm run db:migrate
docker compose up -d --build
docker compose ps
docker compose logs -f app
docker compose logs -f postgres
docker compose exec postgres psql -U wedding_rsvp -d wedding_rsvp
docker compose restart app
curl http://localhost:3000/api/health
```

## Important Paths

- Public pages: `app/`
- Household RSVP actions: `app/rsvp/actions.ts`
- Admin actions: `app/admin/actions.ts`
- Admin household editor: `app/admin/household-manager.tsx`
- Admin validation and persistence service: `lib/admin-validation.ts`,
  `lib/admin-service.ts`
- Database functions: `lib/database.ts`
- Database pool + helpers: `lib/db.ts`
- Migration runner: `lib/migrate.ts`
- Migration CLI script: `scripts/migrate.ts`
- XLSX import template/parser/service: `lib/import-template.ts`,
  `lib/import-parser.ts`, `lib/import-service.ts`, `lib/import-types.ts`
- Admin bulk import UI/actions/routes: `app/admin/bulk-import-families.tsx`,
  `app/admin/import/actions.ts`, `app/admin/import/template/route.ts`
- Startup hook: `instrumentation.ts`
- Authentication: `lib/auth.ts`
- Deployment scripts: `install.sh`, `update.sh`

## Database Schema

PostgreSQL tables created by migration `001_initial_schema`:

Table `migrations`:

- `name TEXT PRIMARY KEY`
- `applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

Table `settings`:

- `key TEXT PRIMARY KEY`
- `value TEXT NOT NULL`
- `rsvps_open` is inserted as `false` when missing.

Table `households`:

- `id BIGSERIAL PRIMARY KEY`
- `household_name TEXT NOT NULL`
- `search_last_name TEXT NOT NULL` (normalized for exact public search)
- optional `contact_email` and `contact_phone`
- `is_locked BOOLEAN NOT NULL DEFAULT FALSE`
- optional `submitted_at TIMESTAMPTZ`
- `created_at` and `updated_at TIMESTAMPTZ`

Table `invited_guests`:

- `id BIGSERIAL PRIMARY KEY`
- `household_id` references `households(id)` with cascade deletion
- `first_name TEXT NOT NULL`
- `last_name TEXT NOT NULL`
- `rsvp_status` constrained to `pending`, `attending`, or `declined`
- optional admin-only `notes`
- `created_at` and `updated_at TIMESTAMPTZ`

## Decisions for Future Sessions

- Wedding display content comes from runtime environment variables where practical.
- Unknown wedding details must remain hidden or use only approved placeholders.
- Public surname search is exact, normalized, rate-limited, and capped at ten
  household results.
- Public household confirmation updates every invited person and locks the
  household in one atomic Postgres transaction with `SELECT ... FOR UPDATE`.
- Only the admin can edit responses or unlock a submitted household.
- Admin household and invited-person edits save to Postgres when the field loses
  focus and display saving, saved, or failure feedback without discarding typed values.
- A household is created transactionally with at least one invited person, and
  its final invited person cannot be deleted separately.
- The app uses signed, eight-hour admin session cookies rather than accounts.
- Rate limiting is intentionally in-memory for the single-process deployment.
- CSV cells that can trigger spreadsheet formulas are prefixed safely.
- Admin `.xlsx` imports are add-only: existing households/guests are matched for
  duplicate detection but never updated or deleted by import.
- Simple import matching uses normalized generated household name + last name.
  The generated name is `The [Last Name] Family`. Legacy templates may still
  supply their former household/person override columns. Duplicate guest
  detection uses same household + same first name + same last name.
- Template limits are `.xlsx` only, 10 MB maximum upload, 5,000 data rows.
- Workbook limits also cap sheets at 10, columns at 50, and cells at 10,000
  characters; formula cells are rejected.
- Uploaded workbooks are decoded with SheetJS. ExcelJS is retained only for
  generating the styled template.
- Proxy forwarding headers are trusted only when `TRUST_PROXY_HEADERS=true`.
- `ADMIN_PASSWORD` is the admin login password. `SESSION_SECRET` signs cookies and
  is never typed by the user.
- Admin mutations use `requireAdminAction()` and explicit allowed origins.
- CSP remains report-only until production validation. HSTS is enabled only
  after HTTPS is stable.
- SheetJS 0.20.3 remains an integrity-pinned official tarball because that
  release is not available from the npm registry.
- The high-severity dependency audit passes. ExcelJS still carries a transitive
  moderate `uuid` advisory pending a compatible upstream release.
- Backups are via Proxmox VM snapshots. No app-level backup script exists.
- The `postgres_data` Docker named volume must never be deleted. Never run
  `docker compose down -v`.
- Reception details are confirmed: Knights of Columbus Hall, 333 Main Street,
  Brookville, IN 47012, directly following Mass.
- Ceremony address is confirmed: St. Joseph's Catholic Church, 7536 Church Ln,
  West Harrison, IN 47060.
- There is no registry. All registry code has been permanently removed.
- The browser tab favicon is `app/icon.png` (512×512), an Apple touch icon is
  `app/apple-icon.png` (180×180). Both are square crops from the bottom half of
  `mark-guerdithe-silhouette.jpg`.
