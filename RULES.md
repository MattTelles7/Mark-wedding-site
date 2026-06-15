# Project Rules

## Priorities

1. Reliability
2. Simplicity
3. Easy deployment
4. Elegant mobile-first design
5. Clear Git history
6. Easy future iteration

## Permanent Stack Decisions

- Next.js App Router with TypeScript
- PostgreSQL through the `pg` (node-postgres) library
- One Docker Compose stack on one Ubuntu or Debian VM: app container + postgres container
- Postgres data stored in Docker named volume `postgres_data` (never delete)
- Database connection via `DATABASE_URL` environment variable (required at runtime)
- No external database provider, auth provider, paid service, or orchestration platform

## Security

Security is a first-class project priority. Every pull request must include a
security review, even when the change appears unrelated to security.

### SQL And Database Access

- Use parameterized queries for every value: `$1`, `$2`, and a values array.
- Never concatenate or interpolate user-controlled values into SQL strings.
- Dynamic table names, columns, sort fields, directions, limits, or offsets are
  allowed only through a hardcoded allowlist.
- DB-facing features require injection regression tests. Run
  `npm run security:scan` to reject obvious interpolated SQL.
- Migration SQL is trusted repository code only. Migrations remain
  forward-only and data-preserving.

### Admin Authentication And CSRF

- Admin authentication is enforced server-side. Client-only protection is
  forbidden.
- Keep `ADMIN_PASSWORD` and `SESSION_SECRET` in environment variables. Never
  place secrets in source, logs, tests, URLs, or documentation.
- Admin cookies must remain signed, `httpOnly`, `sameSite: strict`, and
  `secure` on public HTTPS. `SESSION_COOKIE_SECURE=false` is only for localhost
  or an isolated HTTP test VM.
- Every state-changing admin action must call the centralized
  `requireAdminAction()` guard. Login must call
  `requireTrustedMutationRequest()`. Private admin routes must call
  `authorizeAdminRoute()`.
- The centralized guard must validate admin auth plus `Origin`/`Host` and Fetch
  Metadata. SameSite cookies alone are not CSRF protection.
- Production allowed origins must be explicit. Wildcards are forbidden.

### Input, Output, And Uploads

- Validate all untrusted input on the server and apply explicit length and
  count limits.
- Rely on React escaping and never use `dangerouslySetInnerHTML` for
  user-controlled content.
- Keep CSV formula-injection protection for every user-controlled export cell.
- Admin uploads remain `.xlsx` only, parsed server-side in memory, discarded
  after processing, and add-only.
- Enforce upload byte, sheet, row, column, and cell-length limits. Reject
  formulas and unsupported workbook formats.
- Never log workbook contents, full guest lists, or individual session values.

### Headers, Dependencies, And Logging

- Preserve the security headers in `next.config.ts` and maintain the CSP.
- CSP starts report-only and may move to enforcement only after production
  validation. Enable HSTS only after HTTPS is confirmed stable.
- Commit `package-lock.json`, run `npm run audit:high`, and keep Dependabot
  enabled for npm and GitHub Actions.
- Avoid unnecessary dependencies. Document any non-registry or tarball
  dependency and ensure its lockfile integrity is pinned.
- Log security events through `logSecurityEvent()` without passwords, secrets,
  cookies, database URLs, workbook contents, or full guest data.
- Keep RSVP and admin-login rate limits and the RSVP honeypot.

### Required Security Review Before Merge

1. Does this touch auth, sessions, cookies, admin actions, RSVP submission,
   imports, exports, database queries, install scripts, or dependencies?
2. Can user input reach SQL, filesystem, logs, redirects, headers, HTML, CSV,
   or shell commands?
3. Are all SQL queries parameterized?
4. Are admin mutations protected by auth and origin/CSRF checks?
5. Are inputs validated and length-limited?
6. Are outputs escaped or safely encoded?
7. Are secrets avoided in code, logs, tests, and docs?
8. Does this preserve `postgres_data`?
9. Does this expose a new route, dependency, upload surface, or public data
   surface?
10. What tests prove the security property?

Never commit `.env` or database files. The Postgres data-preservation rules
below are security requirements, not optional deployment guidance.

## Git Workflow

- `main`: stable releases controlled and merged manually by the project owner
- `develop`: active integration
- `feature/*`: feature work
- `fix/*`: bug fixes
- `chore/*`: maintenance

Codex works only on `develop` and `feature/*`, `fix/*`, or `chore/*` branches.
Codex must not merge `develop` into `main` or push meaningful work directly to
`main`. Work on one branch at a time.

When feature, fix, or chore work is complete, Codex must finish the integration
workflow in the same task unless the user explicitly pauses it or a documented
blocker prevents it:

1. Run the full required validation suite.
2. Push the completed branch and open a pull request targeting `develop`.
3. Wait for required GitHub checks and address failures.
4. Merge the passing pull request into `develop`.
5. Fast-forward the local `develop` branch.
6. Delete the merged branch locally and remotely.

Do not leave completed work only on a feature, fix, or chore branch. Audit and
remove redundant branches once their commits are confirmed in `develop`.
Never delete `main` or `develop`.

Prefer Conventional Commits and keep each commit focused on one logical
change.

Before work, inspect Git status, the branch, this file, `PROJECT_STATE.md`, and
`TODO.md`. Before committing, run formatting, linting, type checking, tests,
and the production build. Update the project memory files when state changes.

## Deployment

- Production installation path is `/opt/wedding-rsvp`.
- App listens on port `3000`.
- Rebuilds and installer reruns must preserve the `postgres_data` Docker named volume.
- Never delete the `postgres_data` Docker volume.
- Never run `docker compose down -v` or delete Docker volumes during updates.
- Never delete an existing `.env`.
- Re-running the branch-specific installer must be safe.
- Cloudflare and public TLS are outside this repository.

## Postgres Data Preservation

- Never delete, reset, truncate, replace, or wipe the `postgres_data` Docker volume
  to deploy code, repair a migration, or simplify testing.
- Never run `docker compose down -v`. This destroys the Postgres volume.
- Schema changes must use ordered, forward-only migrations stored in `lib/migrate.ts`.
  Migrations must preserve all household, invited-person, RSVP status, notes,
  settings, and legacy response rows.
- Application rebuilds, container restarts, installer reruns, branch updates,
  and VM reboots must leave the same database data intact.
- Test migrations against a populated database and verify data survival before deploying.
- If a future destructive migration is truly unavoidable, stop and obtain the
  project owner's explicit approval plus a verified backup and rollback plan.
- Backups are handled by the project owner through Proxmox VM snapshots. No
  app-level backup script exists or should be added.
- `DATABASE_URL` must be set in `.env`. The app fails loudly at startup if missing.
- Bulk imports are add-only. Import features may read existing households and
  invited guests for duplicate detection, but must never delete rows or update
  existing household/guest data as part of an import.

## Admin UX

- Admin changes must be stupid-proof: require valid data before creating
  records, show clear inline errors, preserve typed values when persistence
  fails, confirm destructive actions, prevent empty household shells, and make
  save state obvious.
- Prefer immediate, database-backed autosave on field blur for routine edits.
  Do not show a normal Save button when autosave is the established behavior.
- Admin controls must remain usable without horizontal scrolling on a narrow
  phone viewport.
- Admin spreadsheet uploads must be `.xlsx` only, parsed server-side, discarded
  after processing, and shown with clear preview/import summaries and row-level
  errors before data is inserted.
- XLSX uploads must be read through `File.arrayBuffer()` into a Node `Buffer`.
  Use SheetJS for upload parsing because ExcelJS cannot read every structurally
  valid workbook. Keep ExcelJS only for styled template generation, and keep
  both spreadsheet libraries external to the Next.js server bundle. Log
  filename, size, MIME type, parse stage, reader, parsed sheet names, and the
  underlying parser error without logging workbook contents. A readable
  workbook with missing sheets/headers is a format error, not an
  unreadable-file error.
- The downloaded import template is one person per row with `First Name`,
  `Last Name`, `Email`, `Phone`, and `Admin Notes`. Simple imports group the
  same last name into `The [Last Name] Family`. Import remains add-only and
  never updates or deletes existing households or invited people.

## Content

- Do not invent missing wedding content.
- Hide optional missing content or explicitly ask the project owner for it.
- Temporary/sample content must be identified as temporary.

## Avoid

- Kubernetes, MySQL, and external auth providers
- Client-only admin protection
- Hardcoded secrets
- Large UI frameworks without a demonstrated need
- Unrelated refactors during focused work
- `docker compose down -v` (destroys Postgres volume — forbidden)
