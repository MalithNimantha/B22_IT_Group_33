import assert from 'node:assert/strict';
import type { Locator, Page } from 'playwright';
import type { ScenarioWorld } from '../../../support/world';
import {
  Blocked, lookupPlant, newPlantName, requireCategory, state,
} from './batch_04_helpers';

function plantRows(page: Page): Locator {
  return page.locator('table tbody tr');
}

export async function openPlantManagement(world: ScenarioWorld): Promise<Page> {
  const page = await world.usePage();
  page.setDefaultTimeout(15_000);
  page.setDefaultNavigationTimeout(15_000);
  let response = await page.goto('/admin/plants', { waitUntil: 'domcontentloaded' });
  if (!response || response.status() >= 400 ||
      (response.headers()['content-type'] ?? '').includes('application/json')) {
    throw new Blocked('The running application does not serve an Admin Plant Management HTML page at /admin/plants');
  }
  if (new URL(page.url()).pathname === '/admin/login') {
    const username = process.env.M04_ADMIN_USERNAME;
    const password = process.env.M04_ADMIN_PASSWORD;
    if (!username || !password) throw new Blocked('M04 admin credentials are required for UI tests');
    await page.locator('input[name="username"]').fill(username);
    await page.locator('input[name="password"]').fill(password);
    await Promise.all([
      page.waitForURL(url => url.pathname !== '/admin/login'),
      page.getByRole('button', { name: 'Login', exact: true }).click(),
    ]);
    response = await page.goto('/admin/plants', { waitUntil: 'domcontentloaded' });
    if (!response || response.status() >= 400 ||
        (response.headers()['content-type'] ?? '').includes('application/json')) {
      throw new Blocked('Admin login did not lead to a Plant Management HTML page');
    }
  }
  assert.equal(new URL(page.url()).pathname, '/admin/plants',
    'Plant Management did not open at the expected route');
  return page;
}

export async function searchPlant(page: Page, name: string): Promise<void> {
  const search = page.locator('input[name="search"], input[placeholder*="Search" i]').first();
  await search.fill(name);
  const button = page.getByRole('button', { name: /search/i });
  if (await button.count()) await button.click();
  else await search.press('Enter');
  await page.waitForLoadState('domcontentloaded');
}

export async function plantRow(page: Page, name: string): Promise<Locator> {
  const row = plantRows(page).filter({ hasText: name }).first();
  await row.waitFor({ state: 'visible' });
  return row;
}

export async function createPlantThroughUi(world: ScenarioWorld): Promise<string> {
  const page = await openPlantManagement(world);
  const name = newPlantName();
  state(world).uiCreatedName = name;
  const addButton = page.getByRole('link', { name: /add.*plant|new plant|create.*plant/i })
    .or(page.getByRole('button', { name: /add.*plant|new plant|create.*plant/i }));
  if (await addButton.count()) await addButton.first().click();
  else await page.goto('/admin/plants/new', { waitUntil: 'domcontentloaded' });

  await page.locator('input[name="name"]').fill(name);
  const category = page.locator('select[name="categoryId"]');
  const categoryId = state(world).categoryId ?? await requireCategory(world);
  await category.selectOption(String(categoryId));
  await page.locator('input[name="price"]').fill('250');
  await page.locator('input[name="quantity"]').fill('5');
  await page.locator('button[type="submit"]').click();
  await page.waitForLoadState('domcontentloaded');
  const found = await lookupPlant(world, name);
  if (!found) throw new Error('Plant created in UI could not be found through the Plant Management API');
  state(world).plant = found;
  state(world).ownedPlantIds.push(found.id);
  return name;
}

export async function editPlantThroughUi(world: ScenarioWorld): Promise<void> {
  const page = world.page;
  const plant = state(world).plant;
  if (!page || !plant) throw new Error('M04 page or plant fixture is missing');
  const row = await plantRow(page, plant.name);
  const edit = row.getByRole('link', { name: /edit/i })
    .or(row.getByRole('button', { name: /edit/i }))
    .or(row.locator('[title="Edit"]'));
  await edit.first().click();
  await page.locator('input[name="name"]').fill(`${plant.name} updated`);
  await page.locator('input[name="price"]').fill('375');
  await page.locator('input[name="quantity"]').fill('8');
  await page.locator('button[type="submit"]').click();
  await page.waitForLoadState('domcontentloaded');
  state(world).fixtureName = `${plant.name} updated`;
}

export async function requestDelete(page: Page, name: string, confirm: boolean): Promise<void> {
  const row = await plantRow(page, name);
  const deleteControl = row.getByRole('button', { name: /delete|remove/i })
    .or(row.getByRole('link', { name: /delete|remove/i }))
    .or(row.locator('[title="Delete"]'));
  page.once('dialog', async dialog => {
    assert.ok(dialog.message().length > 0, 'Delete confirmation should include a message');
    if (confirm) await dialog.accept();
    else await dialog.dismiss();
  });
  await deleteControl.first().click();
  if (await page.getByRole('dialog').count()) {
    const dialog = page.getByRole('dialog');
    if (confirm) await dialog.getByRole('button', { name: /delete|confirm|yes/i }).click();
    else await dialog.getByRole('button', { name: /cancel|no/i }).click();
  }
  await page.waitForLoadState('domcontentloaded');
}

export async function submitEmptyPlantForm(page: Page): Promise<void> {
  const addButton = page.getByRole('link', { name: /add.*plant|new plant|create.*plant/i })
    .or(page.getByRole('button', { name: /add.*plant|new plant|create.*plant/i }));
  if (await addButton.count()) await addButton.first().click();
  else await page.goto('/admin/plants/new', { waitUntil: 'domcontentloaded' });
  await page.locator('button[type="submit"]').click();
}

