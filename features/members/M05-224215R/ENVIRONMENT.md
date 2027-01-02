# M05 (224215R) local setup

Dashboard, Plant Details and Client Account. 44 cases: 15 API and 29 UI.

Create a `.env` file in the project root (it is ignored by Git):

- `BASE_URL` - application address, for example `http://localhost:8083`.
- `M05_ADMIN_USERNAME`, `M05_ADMIN_PASSWORD` - seeded Admin account.
- `M05_CLIENT_USERNAME`, `M05_CLIENT_PASSWORD` - seeded Client account.

The account values are in the lecturer's Deployment Guide, section 4.2.

Run:

    npm run member -- M05 api
    npm run member -- M05 ui
    npm run member -- M05 all

Report: `reports/M05/all.html`. Set `HEADLESS=false` to watch the browser.

Code structure (Page Object Model): `api/` and `ui/` feature files, `steps/` step definitions and
helpers, `pages/` one class per screen with its locators and actions.

Each scenario creates the data it needs and deletes it afterwards. The Client users `m05active`
and `m05inactive` stay, because the application cannot delete users.

Expected result on the Task 3 build: 40 scenarios pass and 4 fail because of reported defects
(M5_UI_004 BUG-M05-04, M5_UI_016 BUG-M05-03, M5_UI_018 BUG-M05-01, M5_UI_028 BUG-M05-02).
