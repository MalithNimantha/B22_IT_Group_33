import { After } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from 'playwright';
import { setDefaultTimeout } from '@cucumber/cucumber';
import type { ScenarioWorld } from '../../../support/world';

setDefaultTimeout(20_000);

export type JsonRecord = Record<string, unknown>;
export type ApiResult = { status: number; body: unknown };
export type Plant = {
  id: number;
  name: string;
  categoryId: number;
  price: number;
  quantity: number;
};
type Check = { name: string; expected: unknown; actual: unknown; passed: boolean };
export type M04State = {
  token?: string;
  categoryId?: number;
  ownedCategoryIds: number[];
  plant?: Plant;
  ownedPlantIds: number[];
  fixtureName?: string;
  uiCreatedName?: string;
  result?: ApiResult;
  checks: Check[];
};
export type M04World = ScenarioWorld & { m04?: M04State };

export class Blocked extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'Blocked';
  }
}

export function state(world: ScenarioWorld): M04State {
  const memberWorld = world as M04World;
  return memberWorld.m04 ??= { checks: [], ownedPlantIds: [], ownedCategoryIds: [] };
}

export function asRecord(value: unknown): JsonRecord | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  return value as JsonRecord;
}

export function nestedRecord(value: unknown, key: string): JsonRecord | undefined {
  return asRecord(asRecord(value)?.[key]);
}

export function responseData(value: unknown): unknown {
  return nestedRecord(value, 'data') ?? value;
}

export function plantFrom(value: unknown): Plant | undefined {
  const data = asRecord(responseData(value));
  if (!data) return undefined;
  const id = Number(data.id);
  const categoryId = Number(data.categoryId);
  const price = Number(data.price);
  const quantity = Number(data.quantity);
  if (!Number.isInteger(id) || !Number.isInteger(categoryId) ||
      !Number.isFinite(price) || !Number.isFinite(quantity) ||
      typeof data.name !== 'string') return undefined;
  return { id, name: data.name, categoryId, price, quantity };
}

export async function note(world: ScenarioWorld, value: unknown): Promise<void> {
  await world.attach(JSON.stringify(value, null, 2), 'application/json');
}

export async function api(
  world: ScenarioWorld,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  data?: JsonRecord,
  authenticated = true,
): Promise<ApiResult> {
  const context: APIRequestContext = await world.useApi();
  const token = state(world).token;
  const response = await context.fetch(path, {
    method,
    headers: authenticated && token ? { Authorization: `Bearer ${token}` } : {},
    ...(data === undefined ? {} : { data }),
  });
  const text = await response.text();
  let body: unknown;
  try {
    body = JSON.parse(text) as unknown;
  } catch {
    body = { raw: text };
  }
  const safeData = data ? { ...data } : undefined;
  if (safeData && 'password' in safeData) safeData.password = '[redacted]';
  const bodyRecord = asRecord(body);
  const loggedBody = path === '/api/admin/auth/login'
    ? {
      success: bodyRecord?.success,
      message: bodyRecord?.message,
      tokenReturned: typeof nestedRecord(body, 'data')?.token === 'string',
    }
    : body;
  await note(world, {
    method,
    path,
    status: response.status(),
    request: safeData,
    authentication: authenticated && token ? 'Bearer [redacted]' : 'none',
    body: loggedBody,
  });
  return { status: response.status(), body };
}

export async function authenticate(world: ScenarioWorld): Promise<void> {
  const username = process.env.M04_ADMIN_USERNAME;
  const password = process.env.M04_ADMIN_PASSWORD;
  if (!username || !password) throw new Blocked('M04_ADMIN_USERNAME and M04_ADMIN_PASSWORD are required');
  const result = await api(world, 'POST', '/api/admin/auth/login',
    { username, password }, false);
  const data = nestedRecord(result.body, 'data');
  const token = data?.token;
  if (result.status !== 200 || typeof token !== 'string' || token.length === 0)
    throw new Blocked(`M04 admin login is unavailable (HTTP ${result.status})`);
  state(world).token = token;
  await note(world, { purpose: 'M04 admin authentication', status: result.status, tokenReturned: true });
}

export async function requireCategory(world: ScenarioWorld): Promise<number> {
  const current = state(world);
  if (current.categoryId !== undefined) return current.categoryId;
  const result = await api(world, 'GET', '/api/admin/categories?size=100');
  assert.equal(result.status, 200, 'Could not load categories required by Plant Management');
  const data = asRecord(responseData(result.body));
  const rows = Array.isArray(data?.content) ? data.content : Array.isArray(data) ? data : [];
  const categories = rows.map(asRecord).filter((item): item is JsonRecord => item !== undefined);
  const subCategory = categories.find(item =>
    Number.isInteger(Number(item.id)) && item.parentId !== null && item.parentId !== undefined);
  if (subCategory) {
    const categoryId = Number(subCategory.id);
    current.categoryId = categoryId;
    return categoryId;
  }

  let parentId = Number(categories.find(item =>
    Number.isInteger(Number(item.id)) && (item.parentId === null || item.parentId === undefined))?.id);
  if (!Number.isInteger(parentId) || parentId <= 0) {
    const mainName = `M04M-${randomUUID().slice(0, 4)}`;
    const main = await api(world, 'POST', '/api/admin/categories', { name: mainName, parentId: null });
    const mainData = asRecord(responseData(main.body));
    parentId = Number(mainData?.id);
    if (main.status !== 201 || !Number.isInteger(parentId) || parentId <= 0)
      throw new Blocked(`Could not create an M04 main-category fixture (HTTP ${main.status})`);
    current.ownedCategoryIds.push(parentId);
  }

  const subName = `M04S-${randomUUID().slice(0, 4)}`;
  const sub = await api(world, 'POST', '/api/admin/categories', { name: subName, parentId });
  const subData = asRecord(responseData(sub.body));
  const categoryId = Number(subData?.id);
  if (sub.status !== 201 || !Number.isInteger(categoryId) || categoryId <= 0)
    throw new Blocked(`Could not create an M04 sub-category fixture (HTTP ${sub.status})`);
  current.categoryId = categoryId;
  current.ownedCategoryIds.push(categoryId);
  return categoryId;
}

export function newPlantName(): string {
  return `M04 QA ${randomUUID().slice(0, 8)}`;
}

export async function createPlant(world: ScenarioWorld, name = newPlantName()): Promise<Plant> {
  const categoryId = state(world).categoryId ?? await requireCategory(world);
  const payload = { name, categoryId, price: 250, quantity: 5 };
  const result = await api(world, 'POST', '/api/admin/plants', payload);
  const plant = plantFrom(result.body);
  if (result.status !== 201 || !plant)
    throw new Blocked(`Plant fixture creation failed (HTTP ${result.status})`);
  state(world).result = result;
  state(world).plant = plant;
  state(world).fixtureName = plant.name;
  state(world).ownedPlantIds.push(plant.id);
  return plant;
}

export async function lookupPlant(world: ScenarioWorld, name: string): Promise<Plant | undefined> {
  const result = await api(world, 'GET',
    `/api/admin/plants?search=${encodeURIComponent(name)}&size=100`);
  if (result.status !== 200)
    throw new Error(`Could not look up scenario plant "${name}" during verification or cleanup (HTTP ${result.status})`);
  const data = asRecord(responseData(result.body));
  const rows = Array.isArray(data?.content) ? data.content : Array.isArray(data) ? data : [];
  const match = rows.map(plantFrom).find(item => item?.name === name);
  return match;
}

async function cleanupPlants(world: ScenarioWorld): Promise<void> {
  const current = state(world);
  const ids = new Set(current.ownedPlantIds);
  const names = new Set([current.fixtureName, current.uiCreatedName].filter(
    (name): name is string => typeof name === 'string',
  ));
  for (const name of names) {
    const namedPlant = await lookupPlant(world, name);
    if (namedPlant) ids.add(namedPlant.id);
  }
  for (const id of ids) {
    const result = await api(world, 'DELETE', `/api/admin/plants/${id}`);
    if (result.status !== 200 && result.status !== 204 && result.status !== 404)
      throw new Error(`M04 scenario cleanup failed for plant ${id} (HTTP ${result.status})`);
  }
  for (const id of current.ownedCategoryIds.splice(0).reverse()) {
    const result = await api(world, 'DELETE', `/api/admin/categories/${id}`);
    if (result.status !== 200 && result.status !== 204 && result.status !== 404)
      throw new Error(`M04 category cleanup failed for category ${id} (HTTP ${result.status})`);
  }
}

After({ tags: '@M04' }, async function (this: ScenarioWorld) {
  const current = (this as M04World).m04;
  if (!current?.token ||
      (current.ownedPlantIds.length === 0 && current.ownedCategoryIds.length === 0 &&
       current.fixtureName === undefined && current.uiCreatedName === undefined)) return;
  await cleanupPlants(this);
});

export function check(world: ScenarioWorld, name: string, expected: unknown, actual: unknown): void {
  const passed = Object.is(expected, actual);
  state(world).checks.push({ name, expected, actual, passed });
  assert.ok(passed, `${name}: expected ${String(expected)}, received ${String(actual)}`);
}
