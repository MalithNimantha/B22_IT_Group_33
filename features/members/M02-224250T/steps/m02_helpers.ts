import { request, type APIRequestContext } from 'playwright';
import { baseUrl } from '../../../support/config';
import type { ScenarioWorld } from '../../../support/world';

export type ApiResult = {
  status: number;
  body: Record<string, any>;
};

export type CategoryRecord = {
  id: number;
  name: string;
  parentId: number | null;
  [key: string]: unknown;
};

export type M02State = {
  adminToken?: string;
  createdCategoryIds: number[];
  mainCategory?: CategoryRecord;
  subCategory?: CategoryRecord;
  lastResponse?: ApiResult;
};

export type M02World = ScenarioWorld & {
  m02?: M02State;
};

const SAFE_STALE_CHILD_NAMES = new Set(['cactus', 'mini']);

export function state(w: M02World): M02State {
  return (w.m02 ??= { createdCategoryIds: [] });
}

export async function attachNote(w: M02World, data: unknown): Promise<void> {
  await w.attach(JSON.stringify(data, null, 2), 'application/json');
}

export function trackCategoryId(w: M02World, id: unknown): void {
  if (typeof id === 'number' && Number.isInteger(id) && id > 0) {
    const ids = state(w).createdCategoryIds;
    if (!ids.includes(id)) {
      ids.push(id);
    }
  }
}

async function parseBody(text: string): Promise<Record<string, any>> {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, any>) : { value: parsed };
  } catch {
    return { raw: text };
  }
}

export async function apiRequest(
  w: M02World,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  token?: string,
  data?: Record<string, unknown>,
  log = true,
): Promise<ApiResult> {
  const ctx = await w.useApi();
  const response = await ctx.fetch(path, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    ...(data === undefined ? {} : { data }),
  });
  const body = await parseBody(await response.text());
  if (log) {
    await attachNote(w, {
      timeUtc: new Date().toISOString(),
      method,
      path,
      requestBody: data ?? null,
      authentication: token ? 'Bearer [redacted]' : 'none',
      httpStatus: response.status(),
      response: body,
    });
  }
  return { status: response.status(), body };
}

export async function loginAdmin(w: M02World): Promise<string> {
  const s = state(w);
  if (s.adminToken) {
    return s.adminToken;
  }
  const username = process.env.M02_ADMIN_USERNAME || 'admin';
  const password = process.env.M02_ADMIN_PASSWORD || 'Admin@123';
  const result = await apiRequest(
    w,
    'POST',
    '/api/admin/auth/login',
    undefined,
    { username, password },
    false,
  );
  const token = result.body?.data?.token;
  await attachNote(w, {
    purpose: 'M02 Admin authentication',
    username,
    httpStatus: result.status,
    tokenReturned: typeof token === 'string' && token.length > 0,
  });
  if (result.status !== 200 || typeof token !== 'string' || token.length === 0) {
    throw new Error(
      `Admin login failed: HTTP ${result.status}, response=${JSON.stringify(result.body)}`,
    );
  }
  s.adminToken = token;
  return token;
}

export async function listAllCategories(w: M02World): Promise<CategoryRecord[]> {
  const token = await loginAdmin(w);
  const all: CategoryRecord[] = [];
  let page = 1;
  while (true) {
    const res = await apiRequest(
      w,
      'GET',
      `/api/admin/categories?page=${page}&size=100`,
      token,
      undefined,
      false,
    );
    if (res.status !== 200 || res.body?.success !== true) {
      throw new Error(
        `Failed to list categories (page ${page}): HTTP ${res.status}, response=${JSON.stringify(res.body)}`,
      );
    }
    const content = Array.isArray(res.body?.data?.content)
      ? (res.body.data.content as CategoryRecord[])
      : Array.isArray(res.body?.data)
        ? (res.body.data as CategoryRecord[])
        : [];
    all.push(...content);
    const totalPages = typeof res.body?.data?.totalPages === 'number' ? res.body.data.totalPages : 1;
    if (page >= totalPages || content.length === 0) {
      break;
    }
    page += 1;
  }
  return all;
}

export async function createCategory(
  w: M02World,
  name: string,
  parentId: number | null,
): Promise<ApiResult> {
  const token = await loginAdmin(w);
  const result = await apiRequest(w, 'POST', '/api/admin/categories', token, { name, parentId });
  if (result.status === 201 && result.body?.data?.id !== undefined) {
    trackCategoryId(w, result.body.data.id);
  }
  return result;
}

export async function getCategoryById(w: M02World, id: number): Promise<ApiResult> {
  const token = await loginAdmin(w);
  return apiRequest(w, 'GET', `/api/admin/categories/${id}`, token);
}

export async function updateCategoryById(
  w: M02World,
  id: number,
  name: string,
  parentId: number | null,
): Promise<ApiResult> {
  const token = await loginAdmin(w);
  return apiRequest(w, 'PUT', `/api/admin/categories/${id}`, token, { name, parentId });
}

export async function searchCategories(w: M02World, search: string): Promise<ApiResult> {
  const token = await loginAdmin(w);
  return apiRequest(w, 'GET', `/api/admin/categories?search=${encodeURIComponent(search)}`, token);
}

export async function deleteCategoryById(w: M02World, id: number): Promise<ApiResult> {
  const token = await loginAdmin(w);
  return apiRequest(w, 'DELETE', `/api/admin/categories/${id}`, token);
}

export async function ensureCategoryNameAbsent(
  w: M02World,
  name: string,
  parentId: number | null = null,
): Promise<void> {
  const categories = await listAllCategories(w);
  const targetLower = name.toLowerCase();
  const matches = categories.filter(
    (c) =>
      typeof c.name === 'string' &&
      c.name.toLowerCase() === targetLower &&
      (c.parentId ?? null) === parentId,
  );
  if (matches.length === 0) {
    return;
  }
  for (const match of matches) {
    const children = categories.filter((c) => (c.parentId ?? null) === match.id);
    for (const child of children) {
      if (SAFE_STALE_CHILD_NAMES.has(String(child.name).toLowerCase())) {
        const delChild = await deleteCategoryById(w, child.id);
        await attachNote(w, {
          purpose: 'Pre-test cleanup of stale M02 child category',
          categoryId: child.id,
          name: child.name,
          httpStatus: delChild.status,
          response: delChild.body,
        });
        if (delChild.status !== 200 && delChild.status !== 204 && delChild.status !== 404) {
          throw new Error(
            `Could not remove stale child category "${child.name}" (id=${child.id}): HTTP ${delChild.status}`,
          );
        }
      }
    }
    const delRes = await deleteCategoryById(w, match.id);
    await attachNote(w, {
      purpose: 'Pre-test cleanup of stale M02 category',
      categoryId: match.id,
      name: match.name,
      parentId: match.parentId ?? null,
      httpStatus: delRes.status,
      response: delRes.body,
    });
    if (delRes.status !== 200 && delRes.status !== 204 && delRes.status !== 404) {
      throw new Error(
        `Stale category "${match.name}" (id=${match.id}) already exists and could not be safely removed: HTTP ${delRes.status}, response=${JSON.stringify(delRes.body)}`,
      );
    }
  }
}

export async function cleanupCreatedCategories(w: M02World): Promise<void> {
  const s = w.m02;
  if (!s?.adminToken || s.createdCategoryIds.length === 0) {
    return;
  }
  const ctx: APIRequestContext = await request.newContext({ baseURL: baseUrl });
  const errors: string[] = [];
  try {
    // Delete in reverse creation order so sub-categories are removed before their main categories.
    for (const id of [...s.createdCategoryIds].reverse()) {
      const response = await ctx.delete(`/api/admin/categories/${id}`, {
        headers: { Authorization: `Bearer ${s.adminToken}` },
      });
      const body = await parseBody(await response.text());
      await attachNote(w, {
        purpose: 'Cleanup scenario-owned category',
        categoryId: id,
        authentication: 'Bearer [redacted]',
        httpStatus: response.status(),
        response: body,
      });
      if (response.status() === 404) {
        continue;
      }
      if ((response.status() !== 200 && response.status() !== 204) || body?.success === false) {
        errors.push(`Category ${id} cleanup returned HTTP ${response.status()}: ${JSON.stringify(body)}`);
      }
    }
  } finally {
    await ctx.dispose();
  }
  if (errors.length > 0) {
    throw new Error(`Scenario category cleanup failed: ${errors.join('; ')}`);
  }
}
