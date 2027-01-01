import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { type M01World, Blocked, state, note, api, ok } from './batch_01_helpers';

export type SaleRow = { plant: string; quantity: string; total: string; soldDate: string; customer: string; text: string };

export async function openAdmin(w: M01World, path: string): Promise<Page> {
  const username = process.env.M01_ADMIN_USERNAME, password = process.env.M01_ADMIN_PASSWORD;
  if (!username || !password) throw new Blocked('Admin browser credentials are unavailable');
  const page = await w.usePage();
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  if (new URL(page.url()).pathname === '/admin/login') {
    await page.locator('input[name=username]').fill(username);
    await page.locator('input[name=password]').fill(password);
    await Promise.all([
      page.waitForURL(url => url.pathname.startsWith('/admin') && url.pathname !== '/admin/login'),
      page.getByRole('button', { name: 'Login', exact: true }).click(),
    ]);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
  }
  if (new URL(page.url()).pathname !== path)
    throw new Blocked('Admin UI did not open ' + path);
  if (path === '/admin/sales') await page.locator('#sales-table tbody tr').first().waitFor();
  else await page.locator('select[name=plantId]').waitFor();
  await page.waitForLoadState('networkidle');
  return page;
}
export async function saleRows(page: Page): Promise<SaleRow[]> {
  const rows = page.locator('#sales-table tbody tr');
  const result: SaleRow[] = [];
  for (let i = 0; i < await rows.count(); i++) {
    const cells = await rows.nth(i).locator('td').allTextContents();
    if (cells.length < 6) continue;
    result.push({ plant: cells[0].trim(), quantity: cells[1].trim(),
      total: cells[2].trim(), soldDate: cells[3].trim(),
      customer: cells[4].trim(), text: (await rows.nth(i).innerText()).trim() });
  }
  return result;
}
export async function shot(w: M01World, name: string): Promise<void> {
  if (!w.page) throw new Error('Browser page is missing');
  const id = state(w).values.caseId as string;
  const root = process.env.M01_EVIDENCE_DIR;
  if (!root) throw new Error('M01_EVIDENCE_DIR is required outside Git');
  const folder = join(root, id);
  await mkdir(folder, { recursive: true });
  const bytes = await w.page.screenshot({ path: join(folder, name + '.png'), fullPage: true });
  await w.attach(bytes, 'image/png');
  await note(w, { purpose: 'Genuine browser screenshot', caseId: id,
    relativePath: 'Evidence/' + id + '/' + name + '.png' });
}
export function sriLankaMinute(utc: string): string {
  const date = new Date(utc);
  if (Number.isNaN(date.getTime())) throw new Error('Invalid UTC fixture timestamp');
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo',
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    hourCycle: 'h23' }).formatToParts(date);
  const value = (type: string) => parts.find(x => x.type === type)?.value ?? '';
  return value('day') + ' ' + value('month') + ' ' + value('year') + ', ' +
    value('hour') + ':' + value('minute');
}
export async function namedClientForUi(w: M01World, username: 'client_qa03'|'client_qa04'): Promise<void> {
  const password = process.env.M01_CLIENT_FIXTURE_PASSWORD;
  if (!password) throw new Blocked('Named Client fixture password is unavailable');
  const users = ok(await api(w, 'GET', '/api/admin/users?search=' + username,
    state(w).admin), 200, 'Read named Client');
  const found = (users.content as any[]).find(x => x.username === username);
  if (found && found.status !== 'ACTIVE') throw new Blocked(username + ' is not ACTIVE');
  if (!found) {
    const email = username + '.m01@example.test';
    const r = await api(w, 'POST', '/api/client/public/auth/register', undefined,
      { fullName: 'M01 UI Client', email, username, password, confirmPassword: password }, false);
    await note(w, { purpose: 'Register named UI Client', username, httpStatus: r.status,
      requestBody: { fullName: 'M01 UI Client', email, username,
        password: '[redacted]', confirmPassword: '[redacted]' }, response: r.body });
    ok(r, 201, 'Register ' + username);
  }
  const login = await api(w, 'POST', '/api/client/public/auth/login',
    undefined, { username, password }, false);
  await note(w, { purpose: 'Authenticate named UI Client', username, httpStatus: login.status,
    response: login.status === 200
      ? { success: login.body?.success, message: login.body?.message, tokenReturned: !!login.body?.data?.token }
      : login.body });
  if (login.status !== 200 || !login.body?.data?.token)
    throw new Blocked(username + ' cannot authenticate: HTTP ' + login.status + ', ' +
      (login.body?.message ?? 'no message') + '; DEF-001 dependency');
  state(w).client = login.body.data.token;
  state(w).clientName = username;
}
export function uiCheck(w: M01World, id: string, expected: unknown,
  actual: unknown, passed: boolean): void {
  state(w).checks.push({ id, expected, actual, passed });
}

