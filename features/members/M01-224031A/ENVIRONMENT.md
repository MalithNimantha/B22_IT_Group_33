# M01 local execution variables

Set these only in a local ignored `.env` file or the process environment. Never commit values or include them in reports. The application must already be running with the Task 3 JAR against the isolated automation database.

- `BASE_URL` - Task 3 application origin, for example `http://localhost:8083`.
- `M01_ADMIN_USERNAME`, `M01_ADMIN_PASSWORD` - configured seeded Admin account.
- `M01_CLIENT_FIXTURE_PASSWORD` - password for the named `client_qa01` through `client_qa04` fixtures. Missing accounts are registered through the real `/client/register` page with Playwright; the same password is then used with the documented Client login API. It must match any already registered fixture accounts.
- `M01_DEFAULT_CLIENT_USERNAME`, `M01_DEFAULT_CLIENT_PASSWORD` - configured seeded active Client `user`.
- `M01_EVIDENCE_DIR` - absolute path outside Git for genuine Playwright screenshots grouped by case ID.
- `BROWSER_CHANNEL` - optional installed Playwright browser channel; the shared default is `chrome`.
- `HEADLESS` - optional browser mode as supported by the shared framework configuration.

The seeded `user` satisfies workbook cases that require any active Client, including M01-UI-011 through M01-UI-015. These are not named-account substitutions. For identity-independent cases with a named workbook Client, the evidence records the specific original username, the actual `user` account, and the prior authorization. UI-002 and UI-016 retain their named-Client requirements and must be Blocked if the required accounts cannot authenticate.

See `VIVA_RUN_GUIDE.md` for exact local commands. Cucumber attachments redact credentials and tokens.
