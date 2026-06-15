## Summary

Describe the change and its user-visible effect.

## Validation

- [ ] `npm run format`
- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] `npm run security:check`
- [ ] `bash -n install.sh update.sh`

## Security Review

- [ ] I checked whether this touches auth/session/cookies/admin/database/import/export/deploy/dependencies.
- [ ] SQL uses parameterized queries only.
- [ ] Admin mutations use centralized auth + origin/CSRF guard.
- [ ] Inputs are validated and length-limited.
- [ ] User-controlled output is escaped or encoded.
- [ ] No secrets are logged or committed.
- [ ] `postgres_data` is preserved.
- [ ] Security tests were added or not applicable with reason.
- [ ] `npm run security:check` was run or documented.
