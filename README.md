# ITQA Group 33 automation

Shared TypeScript, Cucumber.js and Playwright foundation for the QA Training App. Each member owns separate API and UI features and step definitions. Smoke checks are separate from assignment cases and do not count toward the group target.

## Application setup

Run the lecturer-provided Task 3 JAR **outside this Git repository** with an isolated test database and local application configuration. Never commit the JAR, actual `application.yml`, credentials or tokens. The M01 runtime is stored outside Git in `M01_Workspace/Local_Runtime`. Confirm health before testing.

Copy `.env.example` to `.env` and set `BASE_URL` to the running application. M01 currently uses `http://localhost:8083`; use the URL and port for the application instance you actually start. M06 catalog scenarios create and delete their category and plant fixtures through the Admin App, so set `ADMIN_USERNAME` and `ADMIN_PASSWORD` locally. The default browser channel is installed Google Chrome; set `BROWSER_CHANNEL=chromium` after installing Playwright Chromium if Chrome is unavailable. Do not put credentials or tokens in features or reports.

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

M06 registration tests create Client accounts that cannot be deleted through the application. Run them against a disposable test database and restore/reset that database before repeating the registration suite. M06 catalog scenarios require an initially empty categories and plants list; they create fixtures for each scenario and remove them afterward. Both M06 profiles use Playwright, including the API profile, because fixture setup and cleanup use the Admin App.

M06 scenarios are grouped with `@registration`, `@pagination_search`, `@filter_sort` and `@stock` tags. Run one section at a time with, for example, `npx cucumber-js --profile M06_API --tags '@pagination_search'` or `npx cucumber-js --profile M06_UI --tags '@pagination_search'`.

## Structure and ownership

- `features/support/`: shared world, configuration and cleanup.
- `features/smoke/`: independent read-only checks.
- `features/members/M01-224031A/` through `M06-224084L/`: member-specific API and UI features and steps.
- `cucumber.cjs`: profiles load shared support and only the selected member's steps.
- `scripts/run-member.cjs` and `scripts/run-group.cjs`: report-producing commands.

Add scenarios only inside your member directory and include original case IDs in scenario names. Preserve the workbook's expected results. Reassess previously blocked cases during execution against the selected build. Avoid shared mutable fixture state between members.

