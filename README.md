# Wedding RSVP

A self-hosted invitation-inspired wedding website with household-based public
RSVPs and a password-protected admin dashboard. The app runs on one Ubuntu or
Debian VM with Docker Compose. Data is stored in a PostgreSQL database running
in the same Docker Compose stack.

## Branches

- `main`: stable releases selected and merged manually by the project owner
- `develop`: active integration and VM testing
- `feature/*`, `fix/*`, `chore/*`: focused work merged into `develop`

Do not use `main` as the active development branch.

## Features

- Mobile-first navy/cream invitation homepage
- Live wedding countdown and reduced-motion-aware photo reveals
- Admin-managed households and individual invited people with inline
  validation and at least one person required per household
- Exact surname search and server-validated per-person RSVP responses
- Final household locking with admin-only editing and unlocking
- Database-backed RSVP open/closed setting
- Honeypot and in-memory search/submission rate limiting
- PostgreSQL persistence via Docker Compose named volume `postgres_data`
- Password-protected admin dashboard
- Blur-based autosave with visible admin save status
- Six response summaries, household filtering, editing, and CSV export
- Admin-only `.xlsx` bulk import for households and invited people
- Automatic schema migrations on startup (forward-only, idempotent)
- Docker Compose deployment on port `3000`
- Repeatable install and update scripts

## Local Development

1. Copy the environment template and set credentials:

   ```bash
   cp .env.example .env
   ```

2. Review the key settings:
   - `ADMIN_PASSWORD` is the password entered at `/admin`. The example value
     `admin` is for local and isolated test environments only. Change it before
     making the site publicly reachable.
   - `SESSION_SECRET` signs the admin login cookie. It is **not** the login
     password and is never typed by a user. Set it to a private random value
     of at least 32 characters.
   - `SESSION_COOKIE_SECURE=false` allows admin login over localhost or an
     isolated HTTP test VM. Set it to `true` when the public site uses HTTPS.
   - `ADMIN_ALLOWED_ORIGINS` lists full origins allowed to make private admin
     requests. Production values must use explicit origins without wildcards.
   - `CSP_MODE=report-only` records policy violations without blocking content.
     Change it to `enforce` only after production validation.
   - `ENABLE_HSTS=false` avoids forcing HTTPS in local/test environments. Set it
     to `true` only after public HTTPS is stable, then rebuild the app.
   - `NEXT_SERVER_ACTION_ALLOWED_ORIGINS` lists public hostnames that may submit
     Next.js server actions through Cloudflare/reverse proxies. Defaults include
     `wolfe-wedding.com` and `www.wolfe-wedding.com`.
   - `DATABASE_URL` connects to Postgres. For local dev, you need a running
     Postgres instance (e.g., via Docker: see below).
   - `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` are used by the
     Postgres container started with Docker Compose.

3. Start the full stack with Docker Compose (recommended):

   ```bash
   docker compose up -d --build
   ```

4. Or start only Postgres and run the app with `npm run dev`:

   ```bash
   docker compose up -d postgres
   npm install
   npm run db:migrate
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

Public RSVPs start closed. Sign in at `/admin`, create households and invited
people, then open RSVPs when the invitation list is ready.

The admin creates each household together with its first invited person.
Household and person edits save when a field loses focus. Submitted households
remain editable by the admin and can be reopened for public submission.

## Admin XLSX Bulk Import

The admin dashboard includes **Bulk Import Families** above manual household
entry.

1. Click **Download Template**.
2. Fill out the `Guests` sheet. It is one row per invited person.
3. Upload the completed `.xlsx`.
4. Click **Preview Import**.
5. Review households to create, existing households matched, guests to create,
   duplicate guests skipped, invalid rows, and warnings.
6. Click **Import Valid Rows**.

The template has three sheets: `Guests`, `Instructions`, and `Example`. `Guests`
is first and has these columns:

| Column      | Required? | Meaning                              |
| ----------- | --------- | ------------------------------------ |
| First Name  | Yes       | Invited person's first name          |
| Last Name   | Yes       | Invited person's last name           |
| Email       | No        | Household-level contact email        |
| Phone       | No        | Household-level contact phone        |
| Admin Notes | No        | Private note for this invited person |

People with the same last name are grouped into `The [Last Name] Family`. For
example, Matt Telles and Lilly Telles become `The Telles Family`. This is
intentionally simple; if automatic grouping is wrong, complete the import and
adjust the households manually in the admin dashboard.

The import is **add-only**. It never deletes existing households/guests, never
updates existing household contact data, and never updates existing guest notes
or RSVP statuses. Existing generated households are matched by normalized
`The [Last Name] Family` and last name. Duplicate people are detected by same
household, same first name, and same last name and are skipped. The previous
seven-column template remains accepted for backward compatibility, but new
downloads use only the simple five-column format.

Uploads are parsed in memory and not stored on disk. Only `.xlsx` files are
accepted, with a 10 MB upload limit, 10-sheet limit, 5,000 data-row limit,
50-column limit, and 10,000-character absolute cell limit. Formula cells are
rejected. SheetJS reads uploads for compatibility with structurally valid files
from Excel, Numbers, Google Sheets, LibreOffice, and generated workbook tools.
ExcelJS remains in use only for generating the styled download template.

If an upload cannot be read, check the app server logs. They record the filename,
file size, MIME type, parse stage, reader, parsed sheet names, and underlying
parser error, but never log spreadsheet contents. A readable workbook with a
missing `Guests` sheet or unrecognized required headers is reported as a
workbook format error.

## Quality Checks

```bash
npm run format
npm run lint
npm run typecheck
npm test
npm run build
npm run security:check
```

Database integration tests require `DATABASE_URL` to be set. Tests skip
gracefully without it; CI runs them against a real Postgres instance.

`security:check` scans source query calls for interpolated SQL and runs
`npm audit --audit-level=high`. The SheetJS dependency uses its official
0.20.3 tarball because that release is not published to the npm registry; its
URL and SHA-512 integrity are pinned in `package-lock.json`.

## Security

- Public and admin inputs are validated server-side and database values use
  parameterized PostgreSQL queries.
- State-changing admin actions require a valid signed session, trusted
  `Origin`/`Host`, and acceptable Fetch Metadata.
- Admin cookies are `httpOnly` and `sameSite: strict`; public HTTPS must set
  `SESSION_COOKIE_SECURE=true`.
- CSP defaults to report-only. HSTS is opt-in so local and isolated HTTP test
  deployments continue to work.
- Security events are logged without secrets, session values, workbook
  contents, or full guest lists.
- Every pull request uses the security checklist in
  `.github/pull_request_template.md`.

## Docker

```bash
cp .env.example .env
docker compose up -d --build
```

The app is available at `http://localhost:3000`. Postgres data is stored in the
Docker named volume `postgres_data`. **Never run `docker compose down -v`** —
this deletes that volume and all RSVP data.

## VM Installation

These commands install a fresh VM or safely update an existing installation at
`/opt/wedding-rsvp`.

Develop VM:

```bash
curl -fsSL https://raw.githubusercontent.com/MattTelles7/Mark-wedding-site/develop/install.sh | sudo bash -s -- --branch develop
```

Main VM:

```bash
curl -fsSL https://raw.githubusercontent.com/MattTelles7/Mark-wedding-site/main/install.sh | sudo bash -s -- --branch main
```

The repository is currently private. Unauthenticated `curl` and Git clone
commands cannot read a private GitHub repository. These exact one-liners work
after the repository is public or when GitHub access has been configured for
the VM. The main command also requires the project owner to merge a release
into `main`.

Re-running the same one-liner:

- fetches and checks out the requested branch
- fast-forwards only to the remote branch
- rebuilds and restarts the app and Postgres
- preserves `/opt/wedding-rsvp/.env`
- preserves the `postgres_data` Docker named volume
- generates missing Postgres credentials and admin/session secrets without
  replacing existing values

On a fresh VM install, the installer generates `POSTGRES_PASSWORD`,
`DATABASE_URL`, and (if absent) `ADMIN_PASSWORD`, printing the admin password
once. Store it when shown. Existing `.env` values are never replaced during an
update.

To switch a test VM from `develop` to `main`, run the main one-liner after the
desired release has been merged to `main`. No VM reset is required.

An existing Git-based installation can also be updated directly:

```bash
sudo /opt/wedding-rsvp/update.sh --branch develop
sudo /opt/wedding-rsvp/update.sh --branch main
```

## VM Troubleshooting

```bash
cd /opt/wedding-rsvp
sudo docker compose ps
sudo docker compose logs -f app
sudo docker compose logs -f postgres
sudo docker compose exec postgres psql -U wedding_rsvp -d wedding_rsvp
sudo docker compose restart app
sudo systemctl status docker
curl http://localhost:3000
curl http://localhost:3000/api/health
```

Verify Docker starts on boot:

```bash
sudo systemctl is-enabled docker
sudo systemctl is-active docker
```

Verify reboot and data persistence:

1. Add a test household in `/admin`, open RSVPs, and submit its response.
2. Run `sudo docker compose restart app` and confirm the response remains.
3. Rebuild with `sudo docker compose up -d --build` and confirm it remains.
4. Reboot the VM, reconnect, run `sudo docker compose ps`, and confirm the
   response remains.

**⚠️ NEVER run `docker compose down -v`. This destroys the `postgres_data`
volume and all RSVP data.**

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for deployment details and
[docs/CUSTOMIZATION.md](docs/CUSTOMIZATION.md) for wedding content settings.

## Project Memory

- `RULES.md`: permanent technical and workflow rules
- `PROJECT_STATE.md`: current implementation and deployment state
- `TODO.md`: planned work and acceptance checks
- `CHANGELOG.md`: user-visible changes
