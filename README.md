# ITQA Group 33 automation

Shared TypeScript, Cucumber.js and Playwright foundation for the QA Training App. Each member owns separate API and UI features and step definitions. Smoke checks are separate from assignment cases and do not count toward the group target.

## Application setup

Run the lecturer-provided Task 3 JAR **outside this Git repository** with an isolated test database and local application configuration. Never commit the JAR, actual `application.yml`, credentials or tokens. The M01 runtime is stored outside Git in `M01_Workspace/Local_Runtime`. Confirm health before testing.

Copy `.env.example` to `.env` and set `BASE_URL` to the running application. M01 currently uses `http://localhost:8083`. The default browser channel is installed Google Chrome; set `BROWSER_CHANNEL=chromium` after installing Playwright Chromium if Chrome is unavailable. Do not put secrets in features or reports.

## Install and verify

Use Node.js 22 or another compatible maintained version:

```sh
npm ci
npx playwright install chromium # only if Chrome is unavailable; set BROWSER_CHANNEL=chromium
npm run typecheck
npm run smoke:api
npm run smoke:ui
```

The API smoke reads `/api/health`. The UI smoke opens `/admin` and checks rendered content. Neither creates application records.

## Run assignment cases

```sh
npm run member -- M01 api
npm run member -- M01 ui
npm run member -- M01 all
npm run group
```

Replace M01 with M02 through M06. Group execution runs members sequentially with separate JSON and HTML reports under `reports/<member>/`. Failure screenshots are attached to Cucumber output and saved under `screenshots/`. Generated evidence is ignored by Git.

## Structure and ownership

- `features/support/`: shared world, configuration and cleanup.
- `features/smoke/`: independent read-only checks.
- `features/members/M01-224031A/` through `M06-224084L/`: member-specific API and UI features and steps.
- `cucumber.cjs`: profiles load shared support and only the selected member's steps.
- `scripts/run-member.cjs` and `scripts/run-group.cjs`: report-producing commands.

Add scenarios only inside your member directory and include original case IDs in scenario names. Preserve the workbook's expected results. Reassess previously blocked cases during execution against the selected build. Avoid shared mutable fixture state between members.

