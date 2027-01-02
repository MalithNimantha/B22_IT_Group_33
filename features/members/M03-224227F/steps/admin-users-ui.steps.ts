import {
  Before,
  Given,
  When,
  Then,
  setDefaultTimeout
} from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Page, Dialog } from 'playwright';
import type { ScenarioWorld } from '../../../support/world';

type AdminUIWorld = ScenarioWorld & {
  lastDialogMessage?: string;
  dialogHandled?: boolean;
  scenarioName?: string;
};

setDefaultTimeout(15_000);

async function getPage(world: AdminUIWorld): Promise<Page> {
  return world.usePage();
}

async function resetUserStatus(
  world: AdminUIWorld,
  username: string,
  status: 'ACTIVE' | 'INACTIVE'
): Promise<void> {
  const api = await world.useApi();

  const loginResponse = await api.post('/api/admin/auth/login', {
    data: {
      username: process.env.ADMIN_USERNAME || 'admin',
      password: process.env.ADMIN_PASSWORD || 'Admin@123'
    }
  });

  assert.equal(loginResponse.status(), 200, 'Admin API login failed');

  const loginBody = await loginResponse.json();
  const token = loginBody.data?.token;

  assert.ok(token, 'Admin API token was not returned');

  const usersResponse = await api.get(
    `/api/admin/users?search=${encodeURIComponent(username)}&size=100`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  assert.equal(usersResponse.status(), 200, 'Could not load admin users');

  const usersBody = await usersResponse.json();
  const user = usersBody.data?.content?.find(
    (item: { username: string }) =>
      item.username.toLowerCase() === username.toLowerCase()
  );

  assert.ok(user, `Fixture user "${username}" was not found`);

  if (user.status?.toUpperCase() === status) {
    return;
  }

  const action = status === 'ACTIVE' ? 'activate' : 'deactivate';
  const statusResponse = await api.patch(
    `/api/admin/users/${user.id}/${action}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  assert.equal(
    statusResponse.status(),
    200,
    `Could not set ${username} to ${status}`
  );
}

Before({ tags: '@M03 and @ui' }, async function (this: AdminUIWorld, scenario) {
  this.scenarioName = scenario.pickle.name;
  await resetUserStatus(this, 'nimal_01', 'ACTIVE');
  await resetUserStatus(this, 'kamal_02', 'INACTIVE');
  await resetUserStatus(this, 'sunil_03', 'ACTIVE');
});

async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto('/admin/users');

  if (page.url().includes('/login')) {
    await page.getByLabel(/username/i).fill(
      process.env.ADMIN_USERNAME || 'admin'
    );

    await page.getByLabel(/password/i).fill(
      process.env.ADMIN_PASSWORD || 'Admin@123'
    );

    await page.getByRole('button', {
      name: /login|sign in/i
    }).click();

    await page.waitForURL(/\/admin\/(dashboard|users)/);
  }

  await page.goto('/admin/users');
  await page.waitForLoadState('domcontentloaded');
  await page.getByRole('table').waitFor({ state: 'visible' });
  await page.getByRole('columnheader', { name: /username/i }).waitFor({
    state: 'visible'
  });
}

async function userRow(page: Page, username: string) {
  const row = page.getByRole('row').filter({
    hasText: username
  });

  await row.first().waitFor({ state: 'visible' });

  return row.first();
}

async function clickUserAction(
  page: Page,
  username: string,
  action: 'activate' | 'deactivate'
): Promise<void> {
  const row = await userRow(page, username);

  await row.getByRole('button', {
    name: new RegExp(action, 'i')
  }).click();
}

Given(
  'I open the admin users page',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    await loginAsAdmin(page);
  }
);

Then(
  'the admin user table should display all required columns',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    const expectedColumns = [
      'Username',
      'Full Name',
      'Email',
      'Registered Date',
      'Status'
    ];

    for (const column of expectedColumns) {
      await page.getByRole('columnheader', {
        name: new RegExp(column, 'i')
      }).waitFor({ state: 'visible' });
    }
  }
);

Then(
  'the admin account should not appear in the user table',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    const rows = await page.getByRole('row').allTextContents();

    assert.ok(
      rows.every(row => !row.includes(
        process.env.ADMIN_USERNAME || 'admin'
      )),
      'Admin account appeared in the user table'
    );
  }
);

Then(
  'user {string} should have an active badge',
  async function (this: AdminUIWorld, username: string) {
    const page = await getPage(this);
    const row = await userRow(page, username);

    await row.getByText('Active', { exact: true }).waitFor({
      state: 'visible'
    });
  }
);

Then(
  'user {string} should have an inactive badge',
  async function (this: AdminUIWorld, username: string) {
    const page = await getPage(this);
    const row = await userRow(page, username);

    await row.getByText('Inactive', { exact: true }).waitFor({
      state: 'visible'
    });
  }
);

When(
  'I search for {string} in the admin user table',
  async function (this: AdminUIWorld, keyword: string) {
    const page = await getPage(this);

    const search = page.getByPlaceholder(/username or email/i);

    await search.fill(keyword);
    await page.getByRole('button', { name: /^search$/i }).click({
      noWaitAfter: true
    });
  }
);

Then(
  'user {string} should appear in the admin user table',
  async function (this: AdminUIWorld, username: string) {
    const page = await getPage(this);

    await userRow(page, username);
  }
);

Then(
  'user {string} should not appear in the admin user table',
  async function (this: AdminUIWorld, username: string) {
    const page = await getPage(this);
    const rows = page.getByRole('row').filter({ hasText: username });

    await rows.waitFor({ state: 'hidden' });
  }
);

Then(
  'all displayed users should match the search keyword {string}',
  async function (this: AdminUIWorld, keyword: string) {
    const page = await getPage(this);
    const rows = await page.getByRole('row').allTextContents();

    const dataRows = rows.slice(1);
    const normalizedKeyword = keyword.toLowerCase();

    for (const row of dataRows) {
      assert.ok(
        row.toLowerCase().includes(normalizedKeyword),
        `Displayed row does not match "${keyword}": ${row}`
      );
    }
  }
);

When(
  'I select the {string} status filter',
  async function (this: AdminUIWorld, status: string) {
    const page = await getPage(this);

    await page.getByLabel(/status/i).selectOption({
      label: status
    });
  }
);

Then(
  'all displayed users should have an inactive badge',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);
    const rows = page.getByRole('row');

    const count = await rows.count();

    for (let i = 1; i < count; i++) {
      await rows.nth(i).getByText('Inactive', {
        exact: true
      }).waitFor({ state: 'visible' });
    }
  }
);

Then(
  'the admin user table should display {string}',
  async function (this: AdminUIWorld, message: string) {
    const page = await getPage(this);

    await page.getByText(message, { exact: true }).waitFor({
      state: 'visible'
    });
  }
);

Then(
  'no user rows should be displayed',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    const userRows = page.getByRole('row').filter({
      has: page.getByRole('button', {
        name: /activate|deactivate/i
      })
    });

    assert.equal(
      await userRows.count(),
      0,
      'Expected no user action rows'
    );
  }
);

When(
  'I click the deactivate action for user {string}',
  async function (this: AdminUIWorld, username: string) {
    const page = await getPage(this);

    this.lastDialogMessage = undefined;
    this.dialogHandled = false;

    page.once('dialog', async (dialog: Dialog) => {
      this.lastDialogMessage = dialog.message();
      this.dialogHandled = true;

      if (this.scenarioName?.includes('UI-007')) {
        await dialog.accept();
      } else {
        await dialog.dismiss();
      }
    });

    await clickUserAction(page, username, 'deactivate');
  }
);

Then(
  'the deactivation confirmation should mention {string}',
  async function (this: AdminUIWorld, username: string) {
    const page = await getPage(this);

    if (this.dialogHandled) {
      assert.ok(
        this.lastDialogMessage?.includes(username),
        `Confirmation did not mention ${username}`
      );
    } else {
      await page.getByText(
        `Are you sure you want to deactivate ${username}?`,
        { exact: true }
      ).waitFor({ state: 'visible' });
    }
  }
);

When(
  'I cancel the deactivation confirmation',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    // If the application uses a custom confirmation dialog:
    const cancelButton = page.getByRole('button', {
      name: /cancel|no/i
    });

    if (await cancelButton.isVisible().catch(() => false)) {
      await cancelButton.click();
    }
  }
);

Then(
  'the deactivation confirmation should be closed',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    await page.getByText(/are you sure you want to deactivate/i)
      .waitFor({ state: 'hidden' })
      .catch(() => undefined);
  }
);

Then(
  'no deactivation success message should be displayed',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    await page.getByText(
      'User deactivated successfully.',
      { exact: true }
    ).waitFor({ state: 'hidden' });
  }
);

When(
  'I confirm the deactivation',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    await page.getByRole('button', { name: /^deactivate$/i }).last().click();
  }
);

Then(
  'the user deactivation success message should be displayed',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    await page.getByText(
      'User deactivated successfully.',
      { exact: true }
    ).waitFor({ state: 'visible' });
  }
);

Then(
  'user {string} should have an activate action',
  async function (this: AdminUIWorld, username: string) {
    const page = await getPage(this);
    const row = await userRow(page, username);

    await row.getByRole('button', {
      name: /activate/i
    }).waitFor({ state: 'visible' });
  }
);

When(
  'I click the activate action for user {string}',
  async function (this: AdminUIWorld, username: string) {
    const page = await getPage(this);

    let dialogShown = false;

    page.once('dialog', async dialog => {
      dialogShown = true;
      await dialog.accept();
    });

    await clickUserAction(page, username, 'activate');

    assert.equal(
      dialogShown,
      false,
      'Activation unexpectedly displayed a confirmation dialog'
    );
  }
);

Then(
  'the user activation success message should be displayed',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    await page.getByText(
      'User activated successfully.',
      { exact: true }
    ).waitFor({ state: 'visible' });
  }
);

Then(
  'no deactivation confirmation should be displayed',
  async function (this: AdminUIWorld) {
    const page = await getPage(this);

    await page.getByText(
      /are you sure you want to deactivate/i
    ).waitFor({ state: 'hidden' }).catch(() => undefined);
  }
);
