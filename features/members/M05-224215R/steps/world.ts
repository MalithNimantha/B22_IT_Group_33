// Shared state and helper functions for M05 (224215R): Dashboard, Plant Details & Client Account.
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import type { ScenarioWorld } from '../../../support/world';

export type M05World = ScenarioWorld & {
  token?: string;
  result?: Result;
  plant?: { id: number; name: string };
  subCategoryId?: number;
  before?: { total: number; lowStock: number };
  pageStatus?: number;
  created?: { sales: number[]; plants: number[]; categories: number[] };
};

export type Result = { status: number; body: any; text: string };

const accounts = {
  admin: {
    path: '/api/admin/auth/login',
    username: () => env('M05_ADMIN_USERNAME'),
    password: () => env('M05_ADMIN_PASSWORD'),
  },
  client: {
    path: '/api/client/public/auth/login',
    username: () => env('M05_CLIENT_USERNAME'),
    password: () => env('M05_CLIENT_PASSWORD'),
  },
};
export type Role = keyof typeof accounts;

function env(name: string): string {
  const value = process.env[name];
  assert.ok(value, name + ' is missing. Add it to the .env file (see ENVIRONMENT.md).');
  return value;
}

export function credentials(role: Role): { username: string; password: string } {
  return { username: accounts[role].username(), password: accounts[role].password() };
}

export async function call(w: M05World, method: string, path: string, token?: string,
  data?: Record<string, unknown>): Promise<Result> {
  const api = await w.useApi();
  const response = await api.fetch(path, {
    method,
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    ...(data ? { data } : {}),
  });
  const text = await response.text();
  let body: any = {};
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  return { status: response.status(), body, text };
}

export async function login(w: M05World, role: Role): Promise<string> {
  const result = await call(w, 'POST', accounts[role].path, undefined, credentials(role));
  assert.equal(result.status, 200, role + ' login failed: ' + result.text);
  return result.body.data.token;
}

/** A setup or read request made as Admin. Fails the scenario if the request is refused. */
export async function adminCall(w: M05World, method: string, path: string,
  data?: Record<string, unknown>): Promise<any> {
  const result = await call(w, method, path, await login(w, 'admin'), data);
  assert.ok(result.status < 300, `Setup failed: ${method} ${path} -> ${result.status} ${result.text}`);
  return result.body.data;
}

/** Every row of a paged Admin list. */
export async function listAll(w: M05World, path: string): Promise<any[]> {
  const rows: any[] = [];
  const join = path.includes('?') ? '&' : '?';
  for (let page = 1; ; page++) {
    const data = await adminCall(w, 'GET', `${path}${join}page=${page}&size=100`);
    rows.push(...data.content);
    if (page >= data.totalPages) return rows;
  }
}

/** Records what this scenario created, so that only those records are deleted afterwards. */
export function created(w: M05World) {
  return (w.created ??= { sales: [], plants: [], categories: [] });
}

export async function category(w: M05World, name: string, parentId: number | null = null): Promise<number> {
  const found = (await listAll(w, '/api/admin/categories')).find(c => c.name === name);
  if (found) return found.id;
  const made = await adminCall(w, 'POST', '/api/admin/categories', { name, parentId });
  created(w).categories.push(made.id);
  return made.id;
}

export async function ferns(w: M05World): Promise<number> {
  w.subCategoryId ??= await category(w, 'M01 Ferns', await category(w, 'M01 Indoor'));
  return w.subCategoryId;
}

/** Creates the plant, or puts an existing plant with this name into the required state. */
export async function plant(w: M05World, name: string, price: number, quantity: number) {
  const data = { name, categoryId: await ferns(w), price, quantity };
  const found = (await listAll(w, '/api/admin/plants')).find(p => p.name === name);
  const saved = found
    ? await adminCall(w, 'PUT', '/api/admin/plants/' + found.id, data)
    : await adminCall(w, 'POST', '/api/admin/plants', data);
  if (!found) created(w).plants.push(saved.id);
  w.plant = { id: saved.id, name };
  return w.plant;
}

export async function adminSale(w: M05World, plantId: number, quantity: number): Promise<void> {
  const sale = await adminCall(w, 'POST', '/api/admin/sales', { plantId, quantity });
  created(w).sales.push(sale.id);
}

export async function clientPurchase(w: M05World, plantId: number, quantity: number): Promise<void> {
  const before = new Set((await listAll(w, '/api/admin/sales')).map(s => s.id));
  const result = await call(w, 'POST', '/api/client/purchases', await login(w, 'client'), { plantId, quantity });
  assert.equal(result.status, 201, 'Client purchase failed: ' + result.text);
  const added = (await listAll(w, '/api/admin/sales')).filter(s => !before.has(s.id));
  created(w).sales.push(...added.map(s => s.id));
}

export function page(w: M05World): Page {
  assert.ok(w.page, 'Browser page is missing');
  return w.page;
}
