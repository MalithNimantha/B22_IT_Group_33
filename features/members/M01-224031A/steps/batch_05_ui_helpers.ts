import type { Page } from 'playwright';
import { Blocked, type M01World, state, note } from './batch_01_helpers';

export async function openClient(w: M01World, path: string): Promise<Page> {
  const username = process.env.M01_DEFAULT_CLIENT_USERNAME;
  const password = process.env.M01_DEFAULT_CLIENT_PASSWORD;
  if (username !== 'user' || !password) throw new Blocked('Seeded active Client browser credentials unavailable');
  const page = await w.usePage();
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  if (new URL(page.url()).pathname === '/client/login') {
    await page.locator('input[name=username]').fill(username);
    await page.locator('input[name=password]').fill(password);
    await Promise.all([
      page.waitForURL(url => url.pathname !== '/client/login'),
      page.getByRole('button', { name: 'Login', exact: true }).click(),
    ]);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  }
  if (new URL(page.url()).pathname !== path)
    throw new Blocked('Client UI did not open ' + path);
  await page.waitForLoadState('networkidle');
  return page;
}
export async function recordChecks(w: M01World, caseId: string): Promise<void> {
  await note(w, { caseId, assertionResults: state(w).checks });
}
export function pagePath(page: Page): string { return new URL(page.url()).pathname; }
