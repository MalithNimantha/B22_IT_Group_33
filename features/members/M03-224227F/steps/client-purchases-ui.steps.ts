import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Page, BrowserContext } from 'playwright';
import type { ScenarioWorld } from '../../../support/world';

type ClientUIWorld = ScenarioWorld & {
  adminContext?: BrowserContext;
  adminPage?: Page;
  clientUsername?: string;
  saleDeleted?: boolean;
};

async function getPage(world: ClientUIWorld): Promise<Page> {
  return world.usePage();
}

async function loginClient(
  page: Page,
  username: string
): Promise<void> {
  const passwords: Record<string, string | undefined> = {
    nimal_01: process.env.NIMAL_PASSWORD,
    sunil_03: process.env.SUNIL_PASSWORD,
    kamal_02: process.env.KAMAL_PASSWORD
  };

  const password = passwords[username];

  assert.ok(
    password,
    `Please configure the password for ${username} in your .env file`
  );

  await page.goto('/client/login');

  await page.getByLabel(/username/i).fill(username);
  await page.getByLabel(/password/i).fill(password);

  await page.getByRole('button', {
    name: /login|sign in/i
  }).click();

  await page.waitForLoadState('domcontentloaded');
}

async function loginAdmin(page: Page): Promise<void> {
  await page.goto('/admin');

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
  }

  await page.waitForLoadState('domcontentloaded');
}

async function openAdminContext(
  world: ClientUIWorld
): Promise<Page> {
  assert.ok(world.browser, 'Browser has not been initialized');

  world.adminContext = await world.browser.newContext({
    baseURL: process.env.BASE_URL || 'http://localhost:8080'
  });

  world.adminPage = await world.adminContext.newPage();

  await loginAdmin(world.adminPage);

  return world.adminPage;
}

async function openPurchases(page: Page): Promise<void> {
  await page.goto('/client/purchases');
  await page.waitForLoadState('domcontentloaded');
}

async function purchaseRows(page: Page) {
  return page.getByRole('row');
}

Given(
  'I open a client browser logged in as {string}',
  async function (this: ClientUIWorld, username: string) {
    const page = await getPage(this);

    this.clientUsername = username;

    await loginClient(page, username);
    await openPurchases(page);
  }
);

Given(
  'I open a separate admin browser',
  async function (this: ClientUIWorld) {
    await openAdminContext(this);
  }
);

When(
  'the admin deactivates {string} from the admin browser',
  async function (this: ClientUIWorld, username: string) {
    assert.ok(this.adminPage);

    const row = this.adminPage.getByRole('row').filter({
      hasText: username
    });

    await row.getByRole('button', {
      name: /deactivate/i
    }).click();

    // Handle either a browser confirmation or a custom dialog.
    const dialogPromise = this.adminPage.waitForEvent('dialog', {
      timeout: 1000
    }).then(async dialog => {
      await dialog.accept();
    }).catch(() => undefined);

    await dialogPromise;

    const confirmButton = this.adminPage.getByRole('button', {
      name: /confirm|yes|deactivate/i
    });

    if (await confirmButton.isVisible().catch(() => false)) {
      await confirmButton.click();
    }

    await this.adminPage.getByText(
      'User deactivated successfully.',
      { exact: true }
    ).waitFor({ state: 'visible' });
  }
);

When(
  'the client opens the purchases page again',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    await page.reload();
    await page.waitForLoadState('domcontentloaded');
  }
);

Then(
  'the client should be redirected to the client login page',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    await page.waitForURL('**/client/login');

    assert.ok(
      page.url().includes('/client/login'),
      'Client was not redirected to the login page'
    );
  }
);

Then(
  'the inactive account message should be displayed',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    await page.getByText(
      'Your account is inactive. Please contact support.',
      { exact: true }
    ).waitFor({ state: 'visible' });
  }
);

Given(
  'I log in to the client app as {string}',
  async function (this: ClientUIWorld, username: string) {
    const page = await getPage(this);

    this.clientUsername = username;

    await loginClient(page, username);
  }
);

When(
  'I open the client purchases page',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    await openPurchases(page);
  }
);

Then(
  'the empty purchase history message should be displayed',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    await page.getByText(
      'You have not made any purchases yet.',
      { exact: true }
    ).waitFor({ state: 'visible' });
  }
);

Then(
  'no purchase rows should be displayed',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    const rows = await purchaseRows(page);

    // One row may be the table header.
    assert.ok(
      (await rows.count()) <= 1,
      'Purchase rows were displayed when none were expected'
    );
  }
);

Then(
  'exactly {int} purchase records should be displayed',
  async function (this: ClientUIWorld, expectedCount: number) {
    const page = await getPage(this);

    const rows = await purchaseRows(page);

    // Exclude the table header.
    const actualCount = Math.max(0, (await rows.count()) - 1);

    assert.equal(actualCount, expectedCount);
  }
);

Then(
  'every purchase record should display its required details',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    const requiredColumns = [
      'Plant',
      'Quantity',
      'Unit Price',
      'Total Price',
      'Purchase Date'
    ];

    for (const column of requiredColumns) {
      await page.getByRole('columnheader', {
        name: new RegExp(column, 'i')
      }).waitFor({ state: 'visible' });
    }
  }
);

Then(
  'purchases should be displayed from newest to oldest',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    const rows = await purchaseRows(page);
    const dates: number[] = [];

    const count = await rows.count();

    for (let i = 1; i < count; i++) {
      const rowText = await rows.nth(i).innerText();

      // Extract a date-like value from the purchase row.
      const match = rowText.match(
        /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/
      );

      assert.ok(match, `Could not find a purchase date in row: ${rowText}`);

      const timestamp = new Date(match[0]).getTime();

      assert.ok(
        !Number.isNaN(timestamp),
        `Invalid purchase date: ${match[0]}`
      );

      dates.push(timestamp);
    }

    for (let i = 0; i < dates.length - 1; i++) {
      assert.ok(
        dates[i] >= dates[i + 1],
        'Purchase records are not sorted newest first'
      );
    }
  }
);

Given(
  'I open the client purchases page without logging in',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    await page.goto('/client/purchases');
    await page.waitForLoadState('domcontentloaded');
  }
);

Then(
  'the purchase list should not be displayed',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    assert.ok(
      !(await page.getByRole('table').isVisible().catch(() => false)),
      'Purchase table should not be visible to a guest'
    );
  }
);

Given(
  'I open the admin sales page in a separate browser',
  async function (this: ClientUIWorld) {
    const page = await openAdminContext(this);

    await page.goto('/admin/sales');
    await page.waitForLoadState('domcontentloaded');
  }
);

When(
  'the admin deletes {string} from the sales page',
  async function (this: ClientUIWorld, plantName: string) {
    assert.ok(this.adminPage);

    const row = this.adminPage.getByRole('row').filter({
      hasText: plantName
    });

    await row.first().waitFor({ state: 'visible' });

    await row.getByRole('button', {
      name: /delete/i
    }).click();

    const confirmButton = this.adminPage.getByRole('button', {
      name: /confirm|yes|delete/i
    });

    if (await confirmButton.isVisible().catch(() => false)) {
      await confirmButton.click();
    }

    await this.adminPage.getByText(
      'Sale deleted successfully',
      { exact: true }
    ).waitFor({ state: 'visible' });

    this.saleDeleted = true;
  }
);

When(
  'I refresh the client purchases page',
  async function (this: ClientUIWorld) {
    const page = await getPage(this);

    await page.reload();
    await page.waitForLoadState('domcontentloaded');
  }
);

Then(
  'the sale deletion success message should be displayed',
  async function (this: ClientUIWorld) {
    assert.equal(
      this.saleDeleted,
      true,
      'The sale deletion was not confirmed in the admin browser'
    );
  }
);

Then(
  '{string} should not appear in the purchase history',
  async function (this: ClientUIWorld, plantName: string) {
    const page = await getPage(this);

    await page.getByText(plantName, {
      exact: true
    }).waitFor({ state: 'hidden' });
  }
);

Given(
  'I activate the client account {string} from the admin page',
  async function (this: ClientUIWorld, username: string) {
    const page = await getPage(this);

    await loginAdmin(page);

    const row = page.getByRole('row').filter({
      hasText: username
    });

    await row.getByRole('button', {
      name: /activate/i
    }).click();

    await page.getByText(
      'User activated successfully.',
      { exact: true }
    ).waitFor({ state: 'visible' });
  }
);