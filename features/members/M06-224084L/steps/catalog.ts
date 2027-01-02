import { After, Given, setDefaultTimeout, Then, When, type DataTable } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Page, Response } from 'playwright';
import { adminPassword, adminUsername } from '../../../support/config';
import type { ScenarioWorld } from '../../../support/world';

const publicPlantsPath = '/api/client/public/plants';
setDefaultTimeout(120_000);

type PlantFixture = {
  mainCategory: string;
  subCategory: string;
  name: string;
  price: string;
  quantity: string;
};

async function adminPage(world: ScenarioWorld) {
  assert.ok(adminUsername, 'Set ADMIN_USERNAME in the local .env file to create catalog fixtures');
  assert.ok(adminPassword, 'Set ADMIN_PASSWORD in the local .env file to create catalog fixtures');
  const page = await world.useAdminPage();
  await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Username').fill(adminUsername);
  await page.getByLabel('Password').fill(adminPassword);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.waitForURL((url) => url.pathname === '/admin/dashboard');
  return page;
}

async function ensureCatalogIsEmpty(world: ScenarioWorld): Promise<void> {
  const page = await adminPage(world);
  await page.goto('/admin/categories', { waitUntil: 'domcontentloaded' });
  assert.equal(await dataRowCount(page, 'categories-empty'), 0, 'Catalog fixtures require an empty categories list');
  await page.goto('/admin/plants', { waitUntil: 'domcontentloaded' });
  assert.equal(await dataRowCount(page, 'plants-empty'), 0, 'Catalog fixtures require an empty plants list');
}

async function waitForListReady(page: Page, emptyStateTestId: string): Promise<void> {
  await page.waitForFunction((testId) => {
    const tbody = document.querySelector('table tbody');
    if (!tbody) {
      return false;
    }
    if (tbody.querySelector(`[data-testid="${testId}"]`)) {
      return true;
    }
    return Array.from(tbody.querySelectorAll('tr')).some((row) => {
      const text = (row.textContent ?? '').trim();
      return Boolean(row.querySelector('td:not([colspan])')) && !/^Loading(?:…|\.\.\.)?$/i.test(text);
    });
  }, emptyStateTestId);
}

async function dataRowCount(page: Page, emptyStateTestId: string): Promise<number> {
  await waitForListReady(page, emptyStateTestId);
  const rows = page.getByRole('row');
  let count = 0;
  for (let index = 0; index < await rows.count(); index += 1) {
    const row = rows.nth(index);
    if (await row.getByRole('cell').count() > 0 && await row.locator('td[colspan]').count() === 0) {
      count += 1;
    }
  }
  return count;
}

async function createCategory(
  world: ScenarioWorld,
  name: string,
  parentCategory?: string,
): Promise<void> {
  const page = await world.useAdminPage();
  await page.goto('/admin/categories/add', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Category Name').fill(name);
  if (parentCategory) {
    await page.getByLabel('Parent Category').selectOption({ label: parentCategory });
  }
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  world.catalogFixtureCategories.push(name);
  await page.waitForURL((url) => url.pathname === '/admin/categories');
  await page.getByText('Category created successfully', { exact: true }).waitFor();
}

async function createPlant(world: ScenarioWorld, fixture: PlantFixture): Promise<void> {
  const page = await world.useAdminPage();
  await page.goto('/admin/plants/add', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Plant Name').fill(fixture.name);
  const selectedCategoryIds = await page.getByLabel('Category').selectOption({ label: fixture.subCategory });
  assert.equal(selectedCategoryIds.length, 1, `Could not select sub-category "${fixture.subCategory}"`);
  const categoryId = selectedCategoryIds[0];
  assert.ok(categoryId, `Sub-category "${fixture.subCategory}" has no ID`);
  world.catalogCategoryIds.set(fixture.subCategory, categoryId);
  await page.getByLabel('Price').fill(fixture.price);
  await page.getByLabel('Quantity').fill(fixture.quantity);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  world.catalogFixturePlants.push(fixture.name);
  await page.waitForURL((url) => url.pathname === '/admin/plants');
  await page.getByText('Plant created successfully', { exact: true }).waitFor();
}

async function deleteFixtureRow(
  page: Page,
  listPath: string,
  name: string,
): Promise<void> {
  await page.goto(listPath, { waitUntil: 'domcontentloaded' });
  const emptyStateTestId = listPath === '/admin/categories' ? 'categories-empty' : 'plants-empty';
  await waitForListReady(page, emptyStateTestId);
  const searchPlaceholder = listPath === '/admin/categories' ? 'Category name' : 'Plant name';
  await page.getByPlaceholder(searchPlaceholder).fill(name);
  await page.getByRole('button', { name: 'Search', exact: true }).click();

  const matchingCell = page.getByRole('cell', { name, exact: true });
  await matchingCell.waitFor({ state: 'visible' });
  assert.equal(await matchingCell.count(), 1, `Found multiple fixture rows named "${name}"`);
  const matchingRow = matchingCell.locator('xpath=..');
  await matchingRow.getByRole('button', { name: `Delete ${name}`, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await matchingCell.waitFor({ state: 'detached' });
}

async function cleanupCatalogFixtures(world: ScenarioWorld): Promise<void> {
  if (world.catalogFixturePlants.length === 0 && world.catalogFixtureCategories.length === 0) {
    return;
  }
  const page = await world.useAdminPage();
  await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
  if (page.url().includes('/admin/login')) {
    await page.getByLabel('Username').fill(adminUsername);
    await page.getByLabel('Password').fill(adminPassword);
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/admin/dashboard');
  }
  for (const plant of [...world.catalogFixturePlants].reverse()) {
    await deleteFixtureRow(page, '/admin/plants', plant);
  }
  for (const category of [...world.catalogFixtureCategories].reverse()) {
    await deleteFixtureRow(page, '/admin/categories', category);
  }
  world.catalogFixturePlants = [];
  world.catalogFixtureCategories = [];
  world.catalogCategoryIds.clear();
  world.catalogFilterCategoryId = undefined;
}

Given(
  'the isolated catalog has these plants',
  async function (this: ScenarioWorld, table: DataTable) {
    const fixtures = table.hashes().map((row) => ({
      mainCategory: row.mainCategory ?? '',
      subCategory: row.subCategory ?? '',
      name: row.name ?? '',
      price: row.price ?? '',
      quantity: row.quantity ?? '',
    }));
    assert.ok(fixtures.length > 0, 'At least one catalog fixture is required');
    for (const fixture of fixtures) {
      assert.ok(fixture.mainCategory && fixture.subCategory && fixture.name);
      assert.ok(fixture.name.length >= 3 && fixture.name.length <= 25, `Invalid fixture name: ${fixture.name}`);
      assert.ok(/^\d+(?:\.\d{1,2})?$/.test(fixture.price), `Invalid fixture price for ${fixture.name}`);
      assert.ok(/^\d+$/.test(fixture.quantity), `Invalid fixture quantity for ${fixture.name}`);
      assert.ok(Number(fixture.price) > 0 && Number(fixture.price) <= 10_000, `Invalid fixture price for ${fixture.name}`);
    }
    await ensureCatalogIsEmpty(this);

    const parentCategories = new Set(fixtures.map((fixture) => fixture.mainCategory));
    const subCategories = new Map<string, string>();
    for (const fixture of fixtures) {
      const existingParent = subCategories.get(fixture.subCategory);
      assert.ok(
        existingParent === undefined || existingParent === fixture.mainCategory,
        `Fixture sub-category "${fixture.subCategory}" cannot have multiple parents`,
      );
      subCategories.set(fixture.subCategory, fixture.mainCategory);
    }
    for (const parent of parentCategories) {
      await createCategory(this, parent);
    }
    for (const [subCategory, parent] of subCategories) {
      await createCategory(this, subCategory, parent);
    }
    for (const fixture of fixtures) {
      await createPlant(this, fixture);
    }
  },
);

After(async function (this: ScenarioWorld) {
  await cleanupCatalogFixtures(this);
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function record(value: unknown, description: string): Record<string, unknown> {
  assert.ok(isRecord(value), `${description} must be an object`);
  return value;
}

function catalogData(world: ScenarioWorld): Record<string, unknown> {
  assert.ok(world.apiResponse, 'Catalog API response is missing');
  const body = record(world.apiResponseBody, 'Catalog API response body');
  assert.equal(body.success, true);
  const data = record(body.data, 'Catalog API data');
  assert.ok(Array.isArray(data.content), 'Catalog API content must be an array');
  return data;
}

function catalogItems(world: ScenarioWorld): Array<Record<string, unknown>> {
  const content = catalogData(world).content;
  assert.ok(Array.isArray(content));
  return content.map((item, index) => record(item, `Catalog item ${index + 1}`));
}

function itemNames(world: ScenarioWorld): string[] {
  return catalogItems(world).map((item) => {
    if (typeof item.name !== 'string') {
      throw new Error('Catalog item name must be a string');
    }
    return item.name;
  });
}

function expectedNames(table: DataTable): string[] {
  return table.raw().map(([name]) => name);
}

async function plantDetailNames(world: ScenarioWorld): Promise<string[]> {
  assert.ok(world.page, 'Browser page is missing');
  return world.page.getByRole('link').evaluateAll((links) =>
    links
      .filter((link) => {
        const href = link.getAttribute('href') ?? '';
        return /^\/client\/plants\/\d+$/.test(new URL(href, window.location.origin).pathname);
      })
      .map((link) => link.textContent?.trim() ?? ''),
  );
}

async function requestCatalog(world: ScenarioWorld, path: string): Promise<void> {
  const api = await world.useApi();
  world.apiResponse = await api.get(path);
  world.apiResponseBody = await world.apiResponse.json();
}

function waitForCatalogResponse(page: Page): Promise<Response> {
  return page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === publicPlantsPath && response.request().method() === 'GET';
  });
}

When('I open the guest catalog', async function (this: ScenarioWorld) {
  const page = await this.usePage();
  const responsePromise = waitForCatalogResponse(page);
  await page.goto('/client/plants', { waitUntil: 'domcontentloaded' });
  assert.equal((await responsePromise).status(), 200);
});

When(
  'I open the guest catalog at {string}',
  async function (this: ScenarioWorld, path: string) {
    const page = await this.usePage();
    const responsePromise = waitForCatalogResponse(page);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await responsePromise;
  },
);

When('I search the catalog for {string}', async function (this: ScenarioWorld, search: string) {
  assert.ok(this.page, 'Browser page is missing');
  await this.page.getByLabel('Search by name').fill(search);
  const responsePromise = waitForCatalogResponse(this.page);
  await this.page.getByRole('button', { name: 'Search', exact: true }).click();
  assert.equal((await responsePromise).status(), 200);
});

When(
  'I select {string} from the catalog category filter',
  async function (this: ScenarioWorld, category: string) {
    assert.ok(this.page, 'Browser page is missing');
    const responsePromise = waitForCatalogResponse(this.page);
    await this.page.getByLabel('Category').selectOption({ label: category });
    assert.equal((await responsePromise).status(), 200);
  },
);

When(
  'I select {string} from the catalog sort filter',
  async function (this: ScenarioWorld, sort: string) {
    assert.ok(this.page, 'Browser page is missing');
    const responsePromise = waitForCatalogResponse(this.page);
    await this.page.getByLabel('Sort by').selectOption({ label: sort });
    assert.equal((await responsePromise).status(), 200);
  },
);

When('I go to the next catalog page', async function (this: ScenarioWorld) {
  assert.ok(this.page, 'Browser page is missing');
  const responsePromise = waitForCatalogResponse(this.page);
  await this.page.getByRole('button', { name: 'Next page', exact: true }).click();
  assert.equal((await responsePromise).status(), 200);
});

Then(
  'the catalog displays these plant links in this order',
  async function (this: ScenarioWorld, table: DataTable) {
    const expected = expectedNames(table);
    assert.ok(this.page, 'Browser page is missing');
    if (expected.length > 0) {
      await this.page.getByRole('link', { name: expected[0], exact: true }).waitFor();
    }
    const actual = await plantDetailNames(this);
    assert.deepEqual(actual, expected);
  },
);

Then(
  'the catalog summary reads {string}',
  async function (this: ScenarioWorld, summary: string) {
    assert.ok(this.page, 'Browser page is missing');
    await this.page.getByText(summary, { exact: true }).waitFor();
  },
);

Then('the catalog shows no plant links', async function (this: ScenarioWorld) {
  assert.deepEqual(await plantDetailNames(this), []);
});

Then(
  'the catalog shows the empty message {string}',
  async function (this: ScenarioWorld, message: string) {
    assert.ok(this.page, 'Browser page is missing');
    await this.page.getByText(message, { exact: true }).waitFor();
  },
);

Then(
  'the catalog does not show the plant link {string}',
  async function (this: ScenarioWorld, plant: string) {
    assert.ok(this.page, 'Browser page is missing');
    assert.equal(await this.page.getByRole('link', { name: plant, exact: true }).count(), 0);
  },
);

Then(
  'all {int} catalog cards show category path {string}, price {string}, stock {string} and enabled Buy buttons',
  async function (
    this: ScenarioWorld,
    count: number,
    categoryPath: string,
    price: string,
    stock: string,
  ) {
    assert.ok(this.page, 'Browser page is missing');
    const cards = this.page.locator('.plant-card');
    assert.equal(await cards.count(), count, 'Unexpected number of plant cards');
    for (let index = 0; index < count; index += 1) {
      const card = cards.nth(index);
      assert.equal(await card.getByText(categoryPath, { exact: true }).count(), 1);
      assert.equal(await card.getByText(price, { exact: true }).count(), 1);
      assert.equal(await card.getByText(stock, { exact: true }).count(), 1);
      const buyButton = card.getByRole('button', { name: /^Buy / });
      assert.equal(await buyButton.count(), 1);
      assert.equal(await buyButton.isEnabled(), true);
    }
  },
);

Then(
  'the catalog shows stock {string} and an enabled Buy button',
  async function (this: ScenarioWorld, stock: string) {
    assert.ok(this.page, 'Browser page is missing');
    const stockLabel = this.page.getByText(stock, { exact: true });
    assert.equal(await stockLabel.count(), 1, `Expected one "${stock}" stock label`);
    const card = this.page.locator('.plant-card').filter({ has: stockLabel });
    const buyButton = card.getByRole('button', { name: /^Buy / });
    assert.equal(await buyButton.count(), 1, 'Expected one matching Buy button');
    assert.equal(await buyButton.isEnabled(), true);
  },
);

Then(
  'the catalog shows stock {string} and a disabled Buy button',
  async function (this: ScenarioWorld, stock: string) {
    assert.ok(this.page, 'Browser page is missing');
    const stockLabel = this.page.getByText(stock, { exact: true });
    assert.equal(await stockLabel.count(), 1, `Expected one "${stock}" stock label`);
    const card = this.page.locator('.plant-card').filter({ has: stockLabel });
    const buyButton = card.getByRole('button', { name: /^Buy / });
    assert.equal(await buyButton.count(), 1, 'Expected one matching Buy button');
    assert.equal(await buyButton.isDisabled(), true);
  },
);

When('I request the default public plant catalog', async function (this: ScenarioWorld) {
  await requestCatalog(this, publicPlantsPath);
});

When(
  'I request public catalog page 1 and then page 2',
  async function (this: ScenarioWorld) {
    await requestCatalog(this, `${publicPlantsPath}?page=1`);
    assert.equal(this.apiResponse?.status(), 200);
    this.catalogPageOneIds = catalogItems(this).map((item) => {
      assert.ok(typeof item.id === 'number' || typeof item.id === 'string');
      return item.id;
    });
    await requestCatalog(this, `${publicPlantsPath}?page=2`);
  },
);

When(
  'I search the public plant catalog for {string}',
  async function (this: ScenarioWorld, search: string) {
    await requestCatalog(this, `${publicPlantsPath}?search=${encodeURIComponent(search)}`);
  },
);

When(
  'I request the public plant catalog for sub-category {string}',
  async function (this: ScenarioWorld, category: string) {
    const categoryId = this.catalogCategoryIds.get(category);
    assert.ok(categoryId && /^\d+$/.test(categoryId), `No fixture ID was captured for sub-category "${category}"`);
    this.catalogFilterCategoryId = categoryId;
    await requestCatalog(this, `${publicPlantsPath}?categoryId=${categoryId}`);
  },
);

When(
  'I request the public plant catalog sorted by descending price',
  async function (this: ScenarioWorld) {
    await requestCatalog(this, `${publicPlantsPath}?sortBy=price&sortDir=desc`);
  },
);

When('I request public catalog page {int}', async function (this: ScenarioWorld, page: number) {
  await requestCatalog(this, `${publicPlantsPath}?page=${page}`);
});

Then(
  'the public catalog API returns page {int} of {int} plants with size {int}',
  async function (this: ScenarioWorld, page: number, total: number, size: number) {
    assert.ok(this.apiResponse, 'Catalog API response is missing');
    assert.equal(this.apiResponse.status(), 200);
    const data = catalogData(this);
    assert.equal(data.page, page);
    assert.equal(data.size, size);
    assert.equal(data.totalElements, total);
  },
);

Then(
  'the public catalog API contains these plants in order',
  async function (this: ScenarioWorld, table: DataTable) {
    assert.deepEqual(itemNames(this), expectedNames(table));
  },
);

Then(
  'the public catalog API returns page {int} with only these plants',
  async function (this: ScenarioWorld, page: number, table: DataTable) {
    assert.ok(this.apiResponse, 'Catalog API response is missing');
    assert.equal(this.apiResponse.status(), 200);
    assert.equal(catalogData(this).page, page);
    assert.deepEqual(itemNames(this), expectedNames(table));
  },
);

Then('no plant ID repeats between the requested catalog pages', async function (this: ScenarioWorld) {
  assert.ok(this.catalogPageOneIds, 'Catalog page 1 IDs were not captured');
  const pageTwoIds = catalogItems(this).map((item) => {
    assert.ok(typeof item.id === 'number' || typeof item.id === 'string');
    return item.id;
  });
  assert.equal(pageTwoIds.some((id) => this.catalogPageOneIds?.includes(id)), false);
});

Then(
  'the public catalog API contains exactly these plants',
  async function (this: ScenarioWorld, table: DataTable) {
    assert.ok(this.apiResponse, 'Catalog API response is missing');
    assert.equal(this.apiResponse.status(), 200);
    assert.deepEqual(itemNames(this), expectedNames(table));
  },
);

Then('the public catalog API contains no plants', async function (this: ScenarioWorld) {
  assert.ok(this.apiResponse, 'Catalog API response is missing');
  assert.equal(this.apiResponse.status(), 200);
  assert.deepEqual(itemNames(this), []);
  assert.equal(catalogData(this).totalElements, 0);
});

Then(
  'every returned plant belongs to sub-category {string}',
  async function (this: ScenarioWorld, category: string) {
    const expectedCategoryId = this.catalogCategoryIds.get(category);
    assert.ok(expectedCategoryId, `No fixture ID was captured for sub-category "${category}"`);
    assert.equal(this.catalogFilterCategoryId, expectedCategoryId);
    const categoryId = Number(expectedCategoryId);
    assert.ok(Number.isInteger(categoryId) && categoryId > 0, `No fixture ID was captured for sub-category "${category}"`);
    for (const item of catalogItems(this)) {
      assert.equal(item.categoryId, categoryId);
    }
  },
);

Then(
  'the public catalog API returns status {int} with message {string}',
  async function (this: ScenarioWorld, status: number, message: string) {
    assert.ok(this.apiResponse, 'Catalog API response is missing');
    assert.equal(this.apiResponse.status(), status);
    const body = record(this.apiResponseBody, 'Catalog API error body');
    assert.equal(body.success, false);
    assert.equal(body.message, message);
  },
);

Then(
  'the public catalog API reports {string} as in stock and purchasable without an exact quantity',
  async function (this: ScenarioWorld, plantName: string) {
    assert.ok(this.apiResponse, 'Catalog API response is missing');
    assert.equal(this.apiResponse.status(), 200);
    const item = catalogItems(this).find((plant) => plant.name === plantName);
    assert.ok(item, `Expected catalog result for ${plantName}`);
    assert.equal(item.stockStatus, 'IN_STOCK');
    assert.equal(item.stockLabel, 'In Stock');
    assert.equal(item.canBuy, true);
    assert.ok(item.availableQuantity === null || item.availableQuantity === undefined);
  },
);
