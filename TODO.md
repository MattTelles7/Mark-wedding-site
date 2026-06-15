# TODO

## Before First Release

- [x] Remove all unapproved template content and placeholder personal data.
- [x] Add confirmed names, hosts, wedding date, RSVP deadline, ceremony time,
      and ceremony name.
- [x] Add a live wedding countdown with wedding-day and post-event states.
- [x] Add the supplied hero and portrait photography.
- [x] Replace free-form RSVPs with household and individual invited-person
      responses.
- [x] Add admin RSVP open/closed control stored in database.
- [x] Migrate database from SQLite to PostgreSQL with Docker Compose.
- [x] Fix admin login crash (removed SQLite dependency, all DB calls now async).
- [x] Deploy the PostgreSQL stack to the Debian test VM and verify health.
- [x] Prevent public changes after household confirmation.
- [x] Allow admin response editing and household unlocking.
- [x] Add household/guest CSV export and dashboard counts.
- [x] Require at least one invited person during household creation.
- [x] Add inline admin validation and household-name/surname defaults.
- [x] Autosave admin household, person, status, and notes fields on blur.
- [x] Show explicit admin saving, saved, and failure states.
- [x] Prevent deletion of the final invited person from a household.
- [x] Standardize admin submission status and action labels.
- [x] Add populated-database migration and admin autosave regression tests.
- [x] Test the public pages at 390px and desktop widths.
- [x] Submit and verify a mixed attending/declined household RSVP.
- [x] Confirm admin login, household creation, public locking, admin unlocking,
      and admin response editing through a real browser.
- [x] Add the confirmed ceremony address.
- [x] Add confirmed reception time and location.
- [x] Remove registry section, nav link, and all registry wording.
- [x] Add favicon and Apple touch icon from couple photo.
- [x] Add admin `.xlsx` bulk import template, preview, duplicate detection, and
      add-only final import.
- [x] Parse uploaded `.xlsx` files with SheetJS, retain ExcelJS for template
      generation, and cover namespace-prefixed workbook XML.
- [x] Simplify new XLSX templates to one person per row and group matching last
      names into `The [Last Name] Family`.
- [x] Audit all application SQL and add parameterized-query injection
      regressions plus an interpolated-SQL source scan.
- [x] Add centralized admin session, Origin/Host, and Fetch Metadata guards.
- [x] Add report-only/enforced CSP controls and opt-in HSTS.
- [x] Harden admin cookies, security logging, XLSX limits, dependency auditing,
      Dependabot, and the pull-request security checklist.
- [ ] Validate admin mutations and private exports on the test VM, including a
      rejected fake cross-site Origin request.
- [ ] Validate report-only CSP and all security headers on the public proxy
      path, then set `CSP_MODE=enforce`.
- [ ] Set `SESSION_COOKIE_SECURE=true` and `ENABLE_HSTS=true` only after public
      HTTPS is confirmed stable.
- [ ] Verify the robust XLSX parser on the Debian test VM with template
      re-upload, external/sample workbook preview, populated import, duplicate
      re-upload, and data-preservation checks.
- [ ] Import the real invitation household and guest list using the admin bulk
      import.
- [ ] Test household and invited-person deletion through a real browser.
- [ ] Confirm admin logout through a real browser.
- [x] Confirm health, admin login, the RSVP availability control, and Postgres
      data preservation through container rebuilds on the Debian 13 VM.
- [ ] Confirm household and invited-person data persists through a VM reboot.
- [ ] Test a branch-aware fresh install on a clean Ubuntu or Debian VM.
- [ ] Test switching a VM from `develop` to `main` after a manual release.
- [ ] Configure VM firewall, Cloudflare, DNS, TLS, and backups.
- [ ] Restrict direct VM traffic before trusting proxy IP headers in production.
- [ ] Manually merge the approved release from `develop` to `main`.

## Later

- [ ] Monitor ExcelJS for a compatible release that removes its transitive
      moderate `uuid` advisory; do not apply npm's breaking downgrade.
- [ ] Consider signed invitation codes if surname search is not private enough.
- [ ] Add a database backup helper only if VM-level backups are not adequate.
