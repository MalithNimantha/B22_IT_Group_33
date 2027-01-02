import { After, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {
  type CategoryRecord,
  type M02World,
  cleanupScenarioRecords,
  createCategory,
  createPlant,
  ensureCategoryDatasetEmpty,
  ensureCategoryNameAbsent,
  loginAdmin,
  state,
  trackCategoryId,
  trackUiCategoryName,
} from './m02_helpers';
import {
  clickDeleteForCategory,
  openAdminPage,
  readCategoryRows,
  readSelectOptions,
  searchInCategoryList,
  waitForCategoriesReload,
} from './m02_ui_helpers';

After({ tags: '@M02 and @ui' }, async function (this: M02World) {
  await cleanupScenarioRecords(this);
});

async function createFixtureCategory(
  w: M02World,
  name: string,
  parentId: number | null,
): Promise<CategoryRecord> {
  const res = await createCategory(w, name, parentId);
  assert.equal(
    res.status,
    201,
    `Expected HTTP 201 creating fixture category "${name}", got ${res.status}: ${JSON.stringify(res.body)}`,
  );
  assert.equal(res.body?.success, true);
  assert.equal(typeof res.body?.data?.id, 'number');
  return res.body.data as CategoryRecord;
}

Given(
  'an isolated category dataset with Indoor, Outdoor, Cactus under Indoor, and Trees under Outdoor',
  { timeout: 20000 },
  async function (this: M02World) {
    await loginAdmin(this);
    await ensureCategoryDatasetEmpty(this);
    const indoor = await createFixtureCategory(this, 'Indoor', null);
    const outdoor = await createFixtureCategory(this, 'Outdoor', null);
    await createFixtureCategory(this, 'Cactus', indoor.id);
    await createFixtureCategory(this, 'Trees', outdoor.id);
    state(this).mainCategory = indoor;
  },
);

Given(
  'an isolated category dataset with 11 main categories Cat01 through Cat11',
  { timeout: 25000 },
  async function (this: M02World) {
    await loginAdmin(this);
    await ensureCategoryDatasetEmpty(this);
    for (let i = 1; i <= 11; i += 1) {
      const name = `Cat${String(i).padStart(2, '0')}`;
      await createFixtureCategory(this, name, null);
    }
  },
);

Given(
  'an isolated category dataset with main categories {string}, {string}, and {string}',
  { timeout: 20000 },
  async function (this: M02World, name1: string, name2: string, name3: string) {
    await loginAdmin(this);
    await ensureCategoryDatasetEmpty(this);
    for (const name of [name1, name2, name3]) {
      await createFixtureCategory(this, name, null);
    }
  },
);

Given('the isolated database contains 0 categories', { timeout: 15000 }, async function (this: M02World) {
  await loginAdmin(this);
  await ensureCategoryDatasetEmpty(this);
});

Given(
  'main categories {string} and {string} with sub-category {string} under {string} exist',
  { timeout: 20000 },
  async function (this: M02World, main1: string, main2: string, subName: string, _parentName: string) {
    await loginAdmin(this);
    await ensureCategoryNameAbsent(this, main1, null);
    await ensureCategoryNameAbsent(this, main2, null);
    const createdMain1 = await createFixtureCategory(this, main1, null);
    await createFixtureCategory(this, main2, null);
    await createFixtureCategory(this, subName, createdMain1.id);
    state(this).mainCategory = createdMain1;
  },
);

Given(
  'an additional main category named {string} exists',
  { timeout: 15000 },
  async function (this: M02World, name: string) {
    await ensureCategoryNameAbsent(this, name, null);
    await createFixtureCategory(this, name, null);
  },
);

Given(
  'a plant {string} with price {float} and quantity {int} exists under the sub-category',
  { timeout: 15000 },
  async function (this: M02World, plantName: string, price: number, quantity: number) {
    const sub = state(this).subCategory;
    assert.ok(sub, 'Sub-category fixture is missing');
    const res = await createPlant(this, plantName, sub.id, price, quantity);
    assert.equal(
      res.status,
      201,
      `Expected HTTP 201 creating fixture plant "${plantName}", got ${res.status}: ${JSON.stringify(res.body)}`,
    );
    assert.equal(res.body?.success, true);
  },
);

Given('I open the Categories list page', { timeout: 20000 }, async function (this: M02World) {
  await openAdminPage(this, '/admin/categories');
});

Given('I open the Add Category page', { timeout: 20000 }, async function (this: M02World) {
  await openAdminPage(this, '/admin/categories/add');
});

Given(
  'I open the Edit Category page for the main category',
  { timeout: 20000 },
  async function (this: M02World) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    await openAdminPage(this, `/admin/categories/edit/${main.id}`);
  },
);

Given(
  'I filter by parent {string}, search for {string}, and sort by Name ascending showing only {string}',
  { timeout: 20000 },
  async function (this: M02World, parentLabel: string, searchText: string, expectedCategory: string) {
    const page = this.page!;
    await waitForCategoriesReload(page, async () => {
      await page.locator('[data-testid="category-parent-filter"]').selectOption({ label: parentLabel });
    });
    await searchInCategoryList(page, searchText);
    await waitForCategoriesReload(page, async () => {
      await page.locator('th[data-sort="name"] button.sort-link').click();
    });
    const rows = await readCategoryRows(page);
    assert.deepEqual(
      rows.map((r) => r.name),
      [expectedCategory],
      `Expected precondition table to show only ["${expectedCategory}"], got ${JSON.stringify(rows)}`,
    );
  },
);

When('I click Reset on the Categories list page', { timeout: 15000 }, async function (this: M02World) {
  const page = this.page!;
  await waitForCategoriesReload(page, async () => {
    await page.locator('[data-testid="category-reset-button"]').click();
  });
});

When(
  'I select {string} in the Parent filter without clicking Search',
  { timeout: 15000 },
  async function (this: M02World, parentLabel: string) {
    const page = this.page!;
    await waitForCategoriesReload(page, async () => {
      await page.locator('[data-testid="category-parent-filter"]').selectOption({ label: parentLabel });
    });
  },
);

When('I click the Name column header once', { timeout: 15000 }, async function (this: M02World) {
  const page = this.page!;
  await waitForCategoriesReload(page, async () => {
    await page.locator('th[data-sort="name"] button.sort-link').click();
  });
});

When('I inspect the Parent Category dropdown options', async function (this: M02World) {
  const page = this.page!;
  state(this).values.parentOptions = await readSelectOptions(page, '[data-testid="category-parent"]');
});

When(
  'I enter {string} in Category Name, select {string}, and click Save',
  { timeout: 15000 },
  async function (this: M02World, name: string, parentLabel: string) {
    const page = this.page!;
    await page.locator('[data-testid="category-name"]').fill(name);
    state(this).values.enteredNameValue = await page.locator('[data-testid="category-name"]').inputValue();
    await page.locator('[data-testid="category-parent"]').selectOption({ label: parentLabel });
    if (name.length >= 3 && name.length <= 10) {
      trackUiCategoryName(this, name);
    }
    await page.locator('[data-testid="category-save"]').click();
    await page.waitForLoadState('networkidle');
  },
);

When(
  'I leave Category Name empty, select {string}, and click Save',
  { timeout: 15000 },
  async function (this: M02World, parentLabel: string) {
    const page = this.page!;
    await page.locator('[data-testid="category-name"]').fill('');
    await page.locator('[data-testid="category-parent"]').selectOption({ label: parentLabel });
    await page.locator('[data-testid="category-save"]').click();
  },
);

When(
  'I replace Category Name with {string} and click Save',
  { timeout: 15000 },
  async function (this: M02World, newName: string) {
    const page = this.page!;
    await page.locator('[data-testid="category-name"]').fill(newName);
    await page.locator('[data-testid="category-save"]').click();
    await page.waitForLoadState('networkidle');
  },
);

When('I click Delete for category {string}', { timeout: 15000 }, async function (this: M02World, name: string) {
  const page = this.page!;
  await clickDeleteForCategory(page, name);
});

When(
  'I click Delete for category {string} and click Cancel in the confirmation dialog',
  { timeout: 15000 },
  async function (this: M02World, name: string) {
    const page = this.page!;
    await clickDeleteForCategory(page, name);
    await page.locator('[data-testid="confirm-cancel"]').click();
    await page.locator('[data-testid="confirm-dialog"]').waitFor({ state: 'hidden' });
  },
);

When(
  'I click Delete for category {string} and confirm deletion',
  { timeout: 15000 },
  async function (this: M02World, name: string) {
    const page = this.page!;
    await clickDeleteForCategory(page, name);
    await waitForCategoriesReload(page, async () => {
      await page.locator('[data-testid="confirm-ok"]').click();
    });
    await page.locator('[data-testid="confirm-dialog"]').waitFor({ state: 'hidden' });
  },
);

When('I navigate to {string}', { timeout: 20000 }, async function (this: M02World, path: string) {
  await openAdminPage(this, path);
});

Then(
  'the search box is empty and the Parent filter shows {string}',
  async function (this: M02World, expectedParentLabel: string) {
    const page = this.page!;
    const searchValue = await page.locator('[data-testid="category-search"]').inputValue();
    const parentValue = await page.locator('[data-testid="category-parent-filter"]').inputValue();
    const parentText = (
      await page.locator('[data-testid="category-parent-filter"] option:checked').innerText()
    ).trim();
    assert.equal(
      searchValue,
      '',
      `Expected search input to be cleared ("") after clicking Reset, but got "${searchValue}" (BUG-M02-01)`,
    );
    assert.equal(parentValue, '', `Expected Parent filter value to be "", got "${parentValue}"`);
    assert.equal(
      parentText,
      expectedParentLabel,
      `Expected Parent filter label to be "${expectedParentLabel}", got "${parentText}"`,
    );
  },
);

Then(
  'the Categories table shows rows in order {string}',
  async function (this: M02World, expectedCsv: string) {
    const page = this.page!;
    const expectedNames = expectedCsv.split(',').map((s) => s.trim());
    const rows = await readCategoryRows(page);
    assert.deepEqual(
      rows.map((r) => r.name),
      expectedNames,
      `Expected row order ${JSON.stringify(expectedNames)}, got ${JSON.stringify(rows.map((r) => r.name))}`,
    );
  },
);

Then(
  'the Categories table shows 10 rows {string} through {string} in ID ascending order',
  async function (this: M02World, firstExpected: string, lastExpected: string) {
    const page = this.page!;
    const rows = await readCategoryRows(page);
    assert.equal(rows.length, 10, `Expected 10 rows on page 1, got ${rows.length}`);
    const expectedNames = Array.from({ length: 10 }, (_, i) => `Cat${String(i + 1).padStart(2, '0')}`);
    assert.equal(expectedNames[0], firstExpected);
    assert.equal(expectedNames[9], lastExpected);
    assert.deepEqual(
      rows.map((r) => r.name),
      expectedNames,
    );
    for (let i = 1; i < rows.length; i += 1) {
      assert.ok(
        rows[i].id > rows[i - 1].id,
        `Expected strictly ascending IDs, got ${JSON.stringify(rows.map((r) => r.id))}`,
      );
    }
  },
);

Then(
  'the Categories list summary reads {string}',
  async function (this: M02World, expectedSummary: string) {
    const page = this.page!;
    const summaryText = (await page.locator('[data-testid="list-summary"]').innerText()).trim();
    assert.equal(summaryText, expectedSummary);
  },
);

Then('the pagination displays Previous, Next, and page numbers 1 and 2', async function (this: M02World) {
  const page = this.page!;
  const nav = page.locator('[data-testid="pagination"]');
  await nav.waitFor({ state: 'visible' });
  const labels = (await nav.locator('button.page-link').allTextContents()).map((s) => s.trim());
  assert.deepEqual(labels, ['Previous', '1', '2', 'Next']);
});

Then(
  'the Categories table shows only {string} with Parent {string}',
  async function (this: M02World, expectedName: string, expectedParent: string) {
    const page = this.page!;
    const rows = await readCategoryRows(page);
    assert.equal(rows.length, 1, `Expected 1 row, got ${JSON.stringify(rows)}`);
    assert.equal(rows[0].name, expectedName);
    assert.equal(rows[0].parent, expectedParent);
  },
);

Then('the Name column header displays an ascending sort indicator', async function (this: M02World) {
  const page = this.page!;
  const nameHeader = page.locator('th[data-sort="name"]');
  const ariaSort = await nameHeader.getAttribute('aria-sort');
  const iconClass = (await nameHeader.locator('.sort-icon').getAttribute('class')) ?? '';
  assert.equal(ariaSort, 'ascending', `Expected aria-sort="ascending", got "${ariaSort}"`);
  assert.ok(
    iconClass.split(/\s+/).includes('bi-arrow-up'),
    `Expected ascending sort icon class "bi-arrow-up", got "${iconClass}"`,
  );
});

Then('the Categories table displays {string}', async function (this: M02World, expectedText: string) {
  const page = this.page!;
  const emptyCell = page.locator('[data-testid="categories-empty"]');
  await emptyCell.waitFor({ state: 'visible' });
  assert.equal((await emptyCell.innerText()).trim(), expectedText);
});

Then('the Categories list summary is empty', async function (this: M02World) {
  const page = this.page!;
  const summaryText = ((await page.locator('[data-testid="list-summary"]').textContent()) ?? '').trim();
  assert.equal(summaryText, '', `Expected empty list summary, got "${summaryText}"`);
});

Then(
  'the Parent Category dropdown includes {string}, {string}, and {string}',
  function (this: M02World, opt1: string, opt2: string, opt3: string) {
    const options: string[] = state(this).values.parentOptions ?? [];
    for (const expected of [opt1, opt2, opt3]) {
      assert.ok(
        options.includes(expected),
        `Expected Parent Category dropdown to include "${expected}", got ${JSON.stringify(options)}`,
      );
    }
  },
);

Then(
  'the Parent Category dropdown includes {string} and {string}',
  function (this: M02World, opt1: string, opt2: string) {
    const options: string[] = state(this).values.parentOptions ?? [];
    for (const expected of [opt1, opt2]) {
      assert.ok(
        options.includes(expected),
        `Expected Parent Category dropdown to include "${expected}", got ${JSON.stringify(options)}`,
      );
    }
  },
);

Then('the Parent Category dropdown does not include {string}', function (this: M02World, excluded: string) {
  const options: string[] = state(this).values.parentOptions ?? [];
  assert.equal(
    options.includes(excluded),
    false,
    `Expected Parent Category dropdown NOT to include "${excluded}", got ${JSON.stringify(options)}`,
  );
});

Then(
  'I am redirected to {string} with alert {string}',
  { timeout: 15000 },
  async function (this: M02World, expectedPath: string, expectedAlert: string) {
    const page = this.page!;
    await page.waitForURL((url) => url.pathname === expectedPath, { timeout: 10000 });
    assert.equal(new URL(page.url()).pathname, expectedPath);
    const alertTextEl = page.locator('[data-testid="page-alert"] .alert-text');
    await alertTextEl.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal((await alertTextEl.innerText()).trim(), expectedAlert);
  },
);

Then(
  'searching for {string} shows {string} with Parent {string}',
  { timeout: 15000 },
  async function (this: M02World, query: string, expectedName: string, expectedParent: string) {
    const page = this.page!;
    await searchInCategoryList(page, query);
    const rows = await readCategoryRows(page);
    const match = rows.find((r) => r.name === expectedName);
    assert.ok(match, `Expected "${expectedName}" in search results for "${query}", got ${JSON.stringify(rows)}`);
    trackCategoryId(this, match.id);
    assert.equal(match.parent, expectedParent);
  },
);

Then(
  'searching for {string} shows {string} with the main category ID and Parent {string}',
  { timeout: 15000 },
  async function (this: M02World, query: string, expectedName: string, expectedParent: string) {
    const page = this.page!;
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    await searchInCategoryList(page, query);
    const rows = await readCategoryRows(page);
    const match = rows.find((r) => r.name === expectedName);
    assert.ok(match, `Expected "${expectedName}" in search results for "${query}", got ${JSON.stringify(rows)}`);
    assert.equal(match.id, main.id, `Expected category ID ${main.id}, got ${match.id}`);
    assert.equal(match.parent, expectedParent);
  },
);

Then(
  'the Category Name input retains all 11 characters {string}',
  async function (this: M02World, expectedValue: string) {
    const page = this.page!;
    const actualBeforeSave = state(this).values.enteredNameValue;
    const actualCurrent = await page.locator('[data-testid="category-name"]').inputValue();
    assert.equal(actualBeforeSave, expectedValue);
    assert.equal(actualCurrent, expectedValue);
    assert.equal(actualCurrent.length, 11);
  },
);

Then(
  'validation message {string} is displayed below Category Name',
  async function (this: M02World, expectedMessage: string) {
    const page = this.page!;
    const input = page.locator('[data-testid="category-name"]');
    const errorEl = page.locator('[data-testid="category-name-error"]');
    await errorEl.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal((await errorEl.innerText()).trim(), expectedMessage);
    const inputBox = await input.boundingBox();
    const errorBox = await errorEl.boundingBox();
    assert.ok(inputBox && errorBox, 'Expected bounding boxes for Category Name input and validation message');
    assert.ok(
      errorBox.y >= inputBox.y + inputBox.height - 1,
      `Expected error message below input (input bottom=${inputBox.y + inputBox.height}, error top=${errorBox.y})`,
    );
  },
);

Then('the Add Category form remains open at {string}', async function (this: M02World, expectedPath: string) {
  const page = this.page!;
  assert.equal(new URL(page.url()).pathname, expectedPath);
  assert.equal(await page.locator('[data-testid="category-form"]').isVisible(), true);
});

Then(
  'the confirmation dialog closes and {string} remains in the Categories list',
  async function (this: M02World, categoryName: string) {
    const page = this.page!;
    assert.equal(await page.locator('[data-testid="confirm-dialog"]').isVisible(), false);
    const rows = await readCategoryRows(page);
    assert.ok(
      rows.some((r) => r.name === categoryName),
      `Expected "${categoryName}" to remain in the list, got ${JSON.stringify(rows)}`,
    );
  },
);

Then('{string} remains in the Categories list', async function (this: M02World, categoryName: string) {
  const page = this.page!;
  const rows = await readCategoryRows(page);
  assert.ok(
    rows.some((r) => r.name === categoryName),
    `Expected "${categoryName}" to remain in the list, got ${JSON.stringify(rows)}`,
  );
});

Then(
  'after refreshing the Categories list, {string} is still listed',
  { timeout: 15000 },
  async function (this: M02World, categoryName: string) {
    const page = this.page!;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#categories-body tr').first().waitFor({ state: 'visible' });
    await page.waitForLoadState('networkidle');
    const rows = await readCategoryRows(page);
    assert.ok(
      rows.some((r) => r.name === categoryName),
      `Expected "${categoryName}" to still be listed after refresh, got ${JSON.stringify(rows)}`,
    );
  },
);

Then(
  'the delete confirmation dialog asks {string}',
  async function (this: M02World, expectedPrompt: string) {
    const page = this.page!;
    const msg = page.locator('[data-testid="confirm-message"]');
    await msg.waitFor({ state: 'visible' });
    assert.equal((await msg.innerText()).trim(), expectedPrompt);
  },
);

Then('the delete confirmation dialog shows Cancel and Delete buttons', async function (this: M02World) {
  const page = this.page!;
  const cancelBtn = page.locator('[data-testid="confirm-cancel"]');
  const deleteBtn = page.locator('[data-testid="confirm-ok"]');
  assert.equal(await cancelBtn.isVisible(), true);
  assert.equal((await cancelBtn.innerText()).trim(), 'Cancel');
  assert.equal(await deleteBtn.isVisible(), true);
  assert.equal((await deleteBtn.innerText()).trim(), 'Delete');
});

Then(
  'the Categories list displays alert {string}',
  async function (this: M02World, expectedAlert: string) {
    const page = this.page!;
    const alertTextEl = page.locator('[data-testid="page-alert"] .alert-text');
    await alertTextEl.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal((await alertTextEl.innerText()).trim(), expectedAlert);
  },
);

Then('the Edit Category page displays {string}', async function (this: M02World, expectedMessage: string) {
  const page = this.page!;
  const notFoundEl = page.locator('[data-testid="category-not-found"]');
  await notFoundEl.waitFor({ state: 'visible' });
  assert.equal((await notFoundEl.innerText()).trim(), expectedMessage);
});

Then(
  'a {string} button is displayed instead of the edit form',
  async function (this: M02World, expectedButtonLabel: string) {
    const page = this.page!;
    const backBtn = page.locator('[data-testid="back-to-categories"]');
    await backBtn.waitFor({ state: 'visible' });
    assert.equal((await backBtn.innerText()).trim(), expectedButtonLabel);
    assert.equal(await page.locator('[data-testid="category-form"]').isVisible(), false);
  },
);
