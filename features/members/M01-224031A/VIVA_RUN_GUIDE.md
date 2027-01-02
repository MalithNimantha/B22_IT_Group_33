# M01 automation viva run guide

Run from `D:\UOM Academic\L04S01\IT Quality Assurance\Automation\B22_IT_Group_33` on `ItsMeSaniya_Dev`. The 32 M01 feature files are indexed in `CASE_INDEX.md`. The launcher uses the existing Cucumber profiles, TypeScript steps, Playwright browser settings, and ignored `reports/` directory.

## One-time preparation

1. Install Node.js and the project's existing locked dependencies with `npm ci` if `node_modules` is absent. No extra packages are needed.
2. Keep the lecturer's original Task 3 JAR and actual `application.yml` outside Git in `D:\UOM Academic\L04S01\IT Quality Assurance\Automation\M01_Workspace\Local_Runtime`. The prepared local configuration targets the isolated `qa_training_app_automation_m01_v2` database and port 8083.
3. Start the application manually from that runtime directory using Java 21:

```powershell
cd 'D:\UOM Academic\L04S01\IT Quality Assurance\Automation\M01_Workspace\Local_Runtime'
java -jar .\qa-training-app.jar
```

If Java 21 is not the default `java`, invoke its installed executable explicitly. Return to the repository directory before running the launcher. Check `http://localhost:8083/api/health` for application and database `UP`. Do not start a second instance if one is already running.

## Configure local environment

Use the ignored repository `.env` file or terminal environment variables. Place real values only on your own machine. These placeholders are not credentials:

```dotenv
BASE_URL=http://localhost:8083
M01_ADMIN_USERNAME=<seeded Admin username>
M01_ADMIN_PASSWORD=<seeded Admin password>
M01_CLIENT_FIXTURE_PASSWORD=<password for named client_qa01 through client_qa04>
M01_DEFAULT_CLIENT_USERNAME=user
M01_DEFAULT_CLIENT_PASSWORD=<seeded Client password>
M01_EVIDENCE_DIR=<optional absolute screenshot root outside Git>
BROWSER_CHANNEL=chrome
```

`M01_ADMIN_USERNAME` and `M01_ADMIN_PASSWORD` are needed for live M01 scenarios. The named Client fixture password is needed only by scenarios that use `client_qa01` through `client_qa04`. The default Client username and password are needed only by scenarios that use seeded `user`. The launcher checks only the variables needed for the selection. `BASE_URL` defaults to `http://localhost:8083`; live runs reject another origin. `M01_EVIDENCE_DIR` is optional with the launcher, which chooses a unique per-run screenshot directory under ignored `reports/` if it is absent. `BROWSER_CHANNEL` is optional; the shared browser default is `chrome`. `HEADLESS` is set by the launcher's `--headed` or `--headless` choice. A dry run needs no application, database, credentials, or browser.

Missing named Clients are registered through the actual `/client/register` page, then checked as ACTIVE and authenticated through the documented login API. Existing named accounts must match `M01_CLIENT_FIXTURE_PASSWORD`. This setup keeps original workbook identities and assertions.

## Simple viva commands

```bash
node scripts/run-m01.cjs API-007
node scripts/run-m01.cjs UI-012
node scripts/run-m01.cjs M01-API-007
node scripts/run-m01.cjs M01-UI-012
node scripts/run-m01.cjs api
node scripts/run-m01.cjs ui
node scripts/run-m01.cjs all
node scripts/run-m01.cjs all --dry-run
node scripts/run-m01.cjs UI-012 --dry-run
node scripts/run-m01.cjs UI-012 --headless
node scripts/run-m01.cjs all --headed
```

Individual UI cases and `ui` default to a headed browser. Individual API cases, `api`, and `all` default to headless. The options override those defaults. Running without arguments displays usage. Each invocation creates a unique `reports/m01/<run-id>/` folder containing `cucumber.json` and `cucumber.html`. The launcher prints those paths and the screenshot path. `reports/` and screenshots are ignored by Git. Cucumber's actual exit code is preserved.

## Interpreting results

The previously verified full run on the lecturer's original JAR recorded 27 Passed, 3 Failed, and 2 Blocked. M01-API-011, M01-API-012, and M01-API-015 failed explicit stock assertions. M01-API-004 and M01-UI-016 were Blocked because their required stock checkpoints could not be established. These are associated with existing BUG-M01-01, the Client purchase stock deduction defect. A Failed or Pending/Blocked Cucumber run can exit nonzero. Keep those outcomes honest; the launcher never changes expected results. A dry run checks discovery and step binding only; it does not prove live behavior.
