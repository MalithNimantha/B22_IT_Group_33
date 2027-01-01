# M01 automation viva run guide

Run commands in PowerShell from `D:\UOM Academic\L04S01\IT Quality Assurance\Automation\B22_IT_Group_33` on branch `ItsMeSaniya_Dev`. Start the lecturer-provided Task 3 JAR outside Git against the isolated `qa_training_app_automation_m01_v2` database before testing. Verify `http://localhost:8083/api/health` reports the application and database UP before execution. Install project dependencies from the committed lockfile with `npm ci` if they are absent. Do not place the JAR, actual `application.yml`, credentials, or reports in Git.

## Configure the local process

Fill placeholders locally with the configured test accounts. Never save actual values in a report.

```powershell
$env:BASE_URL = 'http://localhost:8083'
$env:M01_ADMIN_USERNAME = '<seeded Admin username>'
$env:M01_ADMIN_PASSWORD = '<seeded Admin password>'
$env:M01_CLIENT_FIXTURE_PASSWORD = '<password used for named Client fixtures>'
$env:M01_DEFAULT_CLIENT_USERNAME = 'user'
$env:M01_DEFAULT_CLIENT_PASSWORD = '<seeded Client password>'
$env:M01_EVIDENCE_DIR = 'D:\UOM Academic\L04S01\IT Quality Assurance\Automation\M01_Workspace\04_M01_Automation\Viva_Evidence'
```

Missing named Clients, including `client_qa04` for UI-003, are registered through the rendered Client form, then checked as ACTIVE and authenticated through the documented API. The named Client fixture password must match any previously registered `client_qa01` through `client_qa04` accounts. The seeded Client is used as an active Client for identity-independent UI cases. The environment variables are read at runtime; no password or token should be put in source files or command arguments.

## Check and execute

```powershell
npm run typecheck
npx cucumber-js --profile M01_ALL --dry-run
npx cucumber-js --profile M01_API
npx cucumber-js --profile M01_UI
npx cucumber-js --profile M01_ALL
```

For final verification, run `M01_ALL` once after the dry run; it executes the 16 API and 16 UI scenarios sequentially. Run only one of the execution profiles when presenting a particular run. `M01_API` selects 16 API scenarios, `M01_UI` selects 16 UI scenarios, and `M01_ALL` selects all 32. The profile loads only M01 step definitions plus common support. Screenshots appear under `$env:M01_EVIDENCE_DIR/<case ID>/`. Cucumber can exit nonzero for a Pending scenario whose required named Client cannot authenticate; inspect the scenario results to distinguish Blocked from Failed. Fixture cleanup deletes only scenario-owned sales and plants through documented APIs.
