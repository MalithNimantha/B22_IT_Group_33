import { request, type APIRequestContext } from 'playwright';
import type { ScenarioWorld } from '../../../support/world';
import { registerNamedClientThroughUi } from './named_client_registration';

export class Blocked extends Error {}
export class CleanupFailure extends Error {}
export type Result = { status: number; body: any };
export type M01World = ScenarioWorld & { m01?: State };
export type State = {
  admin?: string; client?: string; clientName?: string;
  plantIds: number[]; saleIds: number[]; values: Record<string, any>;
  checks: { id: string; expected: unknown; actual: unknown; passed: boolean }[];
};
export function state(w: M01World): State {
  return w.m01 ??= { plantIds: [], saleIds: [], values: {}, checks: [] };
}
export async function note(w: M01World, data: unknown): Promise<void> {
  await w.attach(JSON.stringify(data, null, 2), 'application/json');
}
export async function api(w: M01World, method: 'GET'|'POST'|'PUT'|'DELETE',
  path: string, token?: string, data?: Record<string, unknown>, log = true): Promise<Result> {
  const ctx = await w.useApi();
  const r = await ctx.fetch(path, {
    method, headers: token ? { Authorization: 'Bearer ' + token } : {},
    ...(data === undefined ? {} : { data }),
  });
  let body: any;
  const text = await r.text();
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (log) await note(w, {
    timeUtc: new Date().toISOString(), method, path, requestBody: data ?? null,
    authentication: token ? 'Bearer [redacted]' : 'none',
    httpStatus: r.status(), response: body,
  });
  return { status: r.status(), body };
}
export function ok(r: Result, status: number, purpose: string): any {
  if (r.status !== status || r.body?.success !== true)
    throw new Blocked(purpose + ': HTTP ' + r.status + ', ' + (r.body?.message ?? 'no message'));
  return r.body.data;
}
export async function admin(w: M01World): Promise<void> {
  const username = process.env.M01_ADMIN_USERNAME, password = process.env.M01_ADMIN_PASSWORD;
  if (!username || !password) throw new Blocked('Local Admin credentials are missing');
  const r = await api(w, 'POST', '/api/admin/auth/login', undefined, { username, password }, false);
  if (r.status !== 200 || !r.body?.data?.token) throw new Blocked('Admin authentication unavailable: HTTP ' + r.status);
  state(w).admin = r.body.data.token;
  await note(w, { purpose: 'Admin authentication', httpStatus: r.status, tokenReturned: true });
}
export async function client(w: M01World, username: 'client_qa01'|'client_qa02'|'client_qa03'|'client_qa04'): Promise<void> {
  const password = process.env.M01_CLIENT_FIXTURE_PASSWORD;
  if (!password) throw new Blocked('Local Client fixture password is missing');
  const a = state(w).admin;
  const users = ok(await api(w, 'GET', '/api/admin/users?search=' + username, a), 200, 'Read Client users');
  const found = (users.content as any[]).find(x => x.username === username);
  if (found && found.status !== 'ACTIVE') throw new Blocked(username + ' exists but is not ACTIVE');
  if (!found) {
    const email = username + '.m01@example.test';
    const observation = await registerNamedClientThroughUi(w, username, password, 'M01 Client QA', email);
    await note(w, { purpose: 'Named Client registration through rendered UI', username, email,
      requestBody: { fullName: 'M01 Client QA', email, username,
        password: '[redacted]', confirmPassword: '[redacted]' }, ...observation });
    if (observation.httpStatus !== 201 || observation.success === false)
      throw new Blocked('UI registration of ' + username + ' failed: HTTP ' + observation.httpStatus +
        ', ' + (observation.message ?? 'no message'));
  }
  const verifiedUsers = ok(await api(w, 'GET', '/api/admin/users?search=' + username, a), 200, 'Verify Client status');
  const verified = (verifiedUsers.content as any[]).find(x => x.username === username);
  await note(w, { purpose: 'Verify named Client is ACTIVE', username,
    userId: verified?.id ?? null, status: verified?.status ?? null });
  if (!verified || verified.status !== 'ACTIVE')
    throw new Blocked(username + ' is not verified ACTIVE after registration');
  const r = await api(w, 'POST', '/api/client/public/auth/login', undefined, { username, password }, false);
  await note(w, { purpose: 'Client fixture authentication', username, httpStatus: r.status,
    response: r.status === 200
      ? { success: r.body?.success, message: r.body?.message, tokenReturned: !!r.body?.data?.token }
      : r.body });
  if (r.status !== 200 || !r.body?.data?.token)
    throw new Blocked(username + ' cannot authenticate: HTTP ' + r.status + ', ' +
      (r.body?.message ?? 'no message') + '; possible DEF-001 dependency');
  state(w).client = r.body.data.token;
  state(w).clientName = username;
}
export async function sales(w: M01World, path = '/api/admin/sales'): Promise<any> {
  return ok(await api(w, 'GET', path, state(w).admin), 200, 'Read Admin sales');
}
export async function emptySales(w: M01World): Promise<void> {
  const list = await sales(w);
  if (list.totalElements !== 0)
    throw new Blocked('Expected zero sales, found ' + list.totalElements + '; no unrelated records will be deleted');
}
async function category(w: M01World): Promise<number> {
  const a = state(w).admin;
  const list = ok(await api(w, 'GET', '/api/admin/categories?size=100', a), 200, 'Read categories');
  const main = (list.content as any[]).find(x => x.name === 'M01 Auto' && x.parentId == null) ??
    ok(await api(w, 'POST', '/api/admin/categories', a, { name: 'M01 Auto', parentId: null }), 201, 'Create main category');
  const list2 = ok(await api(w, 'GET', '/api/admin/categories?size=100', a), 200, 'Read sub-categories');
  const sub = (list2.content as any[]).find(x => x.name === 'Batch One' && x.parentId === main.id) ??
    ok(await api(w, 'POST', '/api/admin/categories', a, { name: 'Batch One', parentId: main.id }), 201, 'Create sub-category');
  return sub.id;
}
export async function plant(w: M01World, name: string, price: number, quantity: number): Promise<any> {
  const a = state(w).admin;
  const list = ok(await api(w, 'GET', '/api/admin/plants?search=' +
    encodeURIComponent(name) + '&size=100', a), 200, 'Read plants');
  const existing = (list.content as any[]).find(x => x.name === name);
  if (existing) throw new Blocked(name + ' already exists; ownership is unverified, so it will not be modified');
  const categoryId = await category(w);
  const created = ok(await api(w, 'POST', '/api/admin/plants', a,
    { name, categoryId, price, quantity }), 201, 'Create ' + name);
  if (!Number.isInteger(created?.id) || created.id <= 0)
    throw new Blocked('Create plant response has no valid ID; cleanup ownership cannot be established');
  state(w).plantIds.push(created.id);
  const returned = { name: created.name, categoryId: created.categoryId,
    price: created.price, quantity: created.quantity };
  await note(w, { purpose: 'Verify created plant response against requested fixture',
    plantId: created.id, requested: { name, categoryId, price, quantity }, returned });
  if (created.name !== name || Number(created.categoryId) !== categoryId ||
      Number(created.price) !== price || Number(created.quantity) !== quantity)
    throw new Blocked('Created plant response does not match requested name, category, price or stock');
  return created;
}
export async function adminSale(w: M01World, plantId: number, quantity: number): Promise<any> {
  const created = ok(await api(w, 'POST', '/api/admin/sales', state(w).admin,
    { plantId, quantity }), 201, 'Create Admin sale');
  state(w).saleIds.push(created.id);
  return created;
}
export async function purchase(w: M01World, plantId: number, quantity: number): Promise<any> {
  const created = ok(await api(w, 'POST', '/api/client/purchases', state(w).client,
    { plantId, quantity }), 201, 'Create Client purchase');
  const list = await sales(w);
  const ownedSales = (list.content as any[]).filter(x => x.plantId === plantId &&
    x.customer === state(w).clientName);
  // Track every sale for this scenario-owned plant before validating details, so cleanup still works on a mismatch.
  for (const row of ownedSales) if (!state(w).saleIds.includes(row.id)) state(w).saleIds.push(row.id);
  const matching = ownedSales.find(x => x.quantity === quantity);
  if (!matching) throw new Blocked('No corresponding Admin sale for Client purchase');
  return { purchase: created, sale: matching };
}
export async function cleanup(w: M01World): Promise<void> {
  const s = w.m01;
  if (!s?.admin) return;
  const ctx: APIRequestContext = await request.newContext({
    baseURL: process.env.BASE_URL || 'http://localhost:8083',
  });
  try {
    for (const id of [...s.saleIds].reverse()) {
      const list = await ctx.get('/api/admin/sales', { headers: { Authorization: 'Bearer ' + s.admin } });
      const rows = (await list.json()).data?.content ?? [];
      if (!rows.some((x: any) => x.id === id)) continue;
      const r = await ctx.delete('/api/admin/sales/' + id,
        { headers: { Authorization: 'Bearer ' + s.admin } });
      const response = await r.json();
      await note(w, { purpose: 'Cleanup scenario-owned sale', saleId: id,
        httpStatus: r.status(), response });
      if (r.status() !== 200 || response?.success !== true)
        throw new CleanupFailure('Sale ' + id + ' cleanup returned HTTP ' + r.status());
    }
    for (const id of [...s.plantIds].reverse()) {
      const r = await ctx.delete('/api/admin/plants/' + id,
        { headers: { Authorization: 'Bearer ' + s.admin } });
      const response = await r.json();
      await note(w, { purpose: 'Cleanup scenario-owned plant', plantId: id,
        httpStatus: r.status(), response });
      if (r.status() !== 200 || response?.success !== true)
        throw new CleanupFailure('Plant ' + id + ' cleanup returned HTTP ' + r.status());
    }
  } finally { await ctx.dispose(); }
}
export async function seededClient(w: M01World, caseId: string, originalWorkbookClient?: string): Promise<void> {
  const username = process.env.M01_DEFAULT_CLIENT_USERNAME;
  const password = process.env.M01_DEFAULT_CLIENT_PASSWORD;
  if (username !== 'user' || !password)
    throw new Blocked('Authorized seeded Client user credentials are unavailable');
  const r = await api(w, 'POST', '/api/client/public/auth/login',
    undefined, { username, password }, false);
  await note(w, {
    purpose: originalWorkbookClient ? 'Authorized Client fixture substitution' : 'Seeded active Client fixture authentication',
    caseId, ...(originalWorkbookClient ? { originalWorkbookClient, actualClient: 'user' }
      : { workbookRoleRequirement: 'any active Client', authenticatedClient: 'user' }),
    httpStatus: r.status, tokenReturned: !!r.body?.data?.token,
  });
  if (r.status !== 200 || !r.body?.data?.token)
    throw new Blocked('Seeded Client user authentication unavailable: HTTP ' + r.status);
  state(w).client = r.body.data.token;
  state(w).clientName = 'user';
}

