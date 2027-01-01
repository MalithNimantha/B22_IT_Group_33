# M01 local environment variables

Set these in a local ignored `.env` file or the process environment. Do not commit values or include them in reports.

- `BASE_URL` - application base URL, currently `http://localhost:8083`.
- `M01_ADMIN_USERNAME` and `M01_ADMIN_PASSWORD` - configured seeded Admin account.
- `M01_CLIENT_FIXTURE_PASSWORD` - password used for the explicitly named registered Client fixtures in Batch 01.
- `M01_DEFAULT_CLIENT_USERNAME` and `M01_DEFAULT_CLIENT_PASSWORD` - seeded Client `user`, used only for previously authorized identity-independent substitutions in M01-API-010, 013 and 014.

The automation reads these values at runtime. It does not save credentials or tokens in Cucumber attachments.


- `M01_EVIDENCE_DIR` - absolute path outside Git for genuine UI screenshots and per-case evidence. Batch 04 uses this for Playwright captures.
