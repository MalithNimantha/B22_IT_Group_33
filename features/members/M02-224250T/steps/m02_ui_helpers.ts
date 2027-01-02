import type { Page } from 'playwright';
import type { M02World } from './m02_helpers';

export type CategoryTableRow = {
  id: number;
  name: string;
  parent: string;
};

export async function openAdminPage(w: M02World, path: string): Promise<Page> {
  const username = process.env.M02_ADMIN_USERNAME || 'admin';
  const password = process.env.M02_ADMIN_PASSWORD || 'Admin@123';
  const page = await w.usePage();

  await page.goto(path, { waitUntil: 'domcontentloaded' });
  if (new URL(page.url()).pathname === '/admin/login') {
    await page.locator('input[name=username]').fill(username);
    await page.locator('input[name=password]').fill(password);
    await Promise.all([
      page.waitForURL((url) => url.pathname.startsWith('/admin') && url.pathname !== '/admin/login'),
      page.getByRole('button', { name: 'Login', exact: true }).click(),
    ]);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  const currentPath = new URL(page.url()).pathname;
  if (currentPath !== path) {
    throw new Error(`Expected Admin UI path ${path}, but landed on ${currentPath}`);
  }

  if (path === '/admin/categories') {
    await page.locator('#categories-body tr').first().waitFor({ state: 'visible' });
  } else if (path === '/admin/categories/add') {
    await page.locator('#form-card').waitFor({ state: 'visible' });
    await page.locator('[data-testid="category-name"]').waitFor({ state: 'visible' });
  } else if (path.startsWith('/admin/categories/edit/')) {
    await Promise.race([
      page.locator('#form-card:not(.d-none)').waitFor({ state: 'visible' }),
      page.locator('#not-found:not(.d-none)').waitFor({ state: 'visible' }),
    ]);
  }

  await page.waitForLoadState('networkidle');
  return page;
}

export async function readCategoryRows(page: Page): Promise<CategoryTableRow[]> {
  const rows = page.locator('#categories-body tr[data-id]');
  const count = await rows.count();
  const result: CategoryTableRow[] = [];
  for (let i = 0; i < count; i += 1) {
    const row = rows.nth(i);
    const idAttr = await row.getAttribute('data-id');
    const name = (await row.locator('td.category-name').innerText()).trim();
    const parent = (await row.locator('td.category-parent').innerText()).trim();
    result.push({
      id: Number(idAttr),
      name,
      parent,
    });
  }
  return result;
}

export async function readSelectOptions(page: Page, selector: string): Promise<string[]> {
  const options = await page.locator(`${selector} option`).allTextContents();
  return options.map((opt) => opt.trim());
}

export async function waitForCategoriesReload(
  page: Page,
  action: () => Promise<void>,
): Promise<void> {
  const responsePromise = page.waitForResponse(
    (res) =>
      new URL(res.url()).pathname === '/api/admin/categories' &&
      res.request().method() === 'GET',
    { timeout: 10000 },
  );
  await action();
  await responsePromise;
  await page.waitForLoadState('networkidle');
}

export async function searchInCategoryList(page: Page, term: string): Promise<void> {
  await page.locator('[data-testid="category-search"]').fill(term);
  await waitForCategoriesReload(page, async () => {
    await page.locator('[data-testid="category-search-button"]').click();
  });
}

export async function clickDeleteForCategory(page: Page, name: string): Promise<void> {
  const row = page
    .locator('#categories-body tr[data-id]')
    .filter({ has: page.locator('td.category-name', { hasText: new RegExp(`^${escapeRegExp(name)}$`) }) });
  await row.locator('button.btn-delete').click();
  await page.locator('[data-testid="confirm-dialog"].show').waitFor({ state: 'visible' });
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
