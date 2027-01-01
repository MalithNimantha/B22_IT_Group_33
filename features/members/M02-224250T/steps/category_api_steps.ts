import { After, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {
  type CategoryRecord,
  type M02World,
  cleanupCreatedCategories,
  createCategory,
  deleteCategoryById,
  ensureCategoryNameAbsent,
  getCategoryById,
  listAllCategories,
  loginAdmin,
  searchCategories,
  state,
  updateCategoryById,
} from './m02_helpers';

After({ tags: '@M02 and @api' }, async function (this: M02World) {
  await cleanupCreatedCategories(this);
});

Given('I am authenticated as an Admin for M02', async function (this: M02World) {
  await loginAdmin(this);
});

Given('no stale main category named {string} exists', async function (this: M02World, name: string) {
  await ensureCategoryNameAbsent(this, name, null);
});

Given('a main category named {string} exists', async function (this: M02World, name: string) {
  await ensureCategoryNameAbsent(this, name, null);
  const res = await createCategory(this, name, null);
  assert.equal(
    res.status,
    201,
    `Expected HTTP 201 when creating fixture main category "${name}", got ${res.status}: ${JSON.stringify(res.body)}`,
  );
  assert.equal(res.body?.success, true);
  assert.equal(typeof res.body?.data?.id, 'number');
  state(this).mainCategory = res.body.data as CategoryRecord;
});

Given(
  'a sub-category named {string} exists under the main category',
  async function (this: M02World, name: string) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture must be created before sub-category fixture');
    await ensureCategoryNameAbsent(this, name, main.id);
    const res = await createCategory(this, name, main.id);
    assert.equal(
      res.status,
      201,
      `Expected HTTP 201 when creating fixture sub-category "${name}", got ${res.status}: ${JSON.stringify(res.body)}`,
    );
    assert.equal(res.body?.success, true);
    assert.equal(typeof res.body?.data?.id, 'number');
    state(this).subCategory = res.body.data as CategoryRecord;
  },
);

Given('no unrelated categories matching {string} exist', async function (this: M02World, query: string) {
  await ensureCategoryNameAbsent(this, 'Indoor', null);
  await ensureCategoryNameAbsent(this, 'Outdoor', null);
  const categories = await listAllCategories(this);
  const needle = query.toLowerCase();
  const unexpected = categories.filter(
    (c) => typeof c.name === 'string' && c.name.toLowerCase().includes(needle),
  );
  assert.equal(
    unexpected.length,
    0,
    `Expected no pre-existing categories matching "${query}", found: ${JSON.stringify(unexpected.map((c) => ({ id: c.id, name: c.name })))}`,
  );
});

Given(
  'main categories {string}, {string}, and {string} exist',
  async function (this: M02World, name1: string, name2: string, name3: string) {
    for (const name of [name1, name2, name3]) {
      await ensureCategoryNameAbsent(this, name, null);
      const res = await createCategory(this, name, null);
      assert.equal(
        res.status,
        201,
        `Expected HTTP 201 when creating fixture main category "${name}", got ${res.status}: ${JSON.stringify(res.body)}`,
      );
      assert.equal(res.body?.success, true);
      assert.equal(typeof res.body?.data?.id, 'number');
    }
  },
);

Given('category ID {int} does not exist', async function (this: M02World, id: number) {
  const categories = await listAllCategories(this);
  const exists = categories.some((c) => c.id === id);
  assert.equal(exists, false, `Precondition failed: category ID ${id} already exists`);
});

When('I create a main category named {string}', async function (this: M02World, name: string) {
  state(this).lastResponse = await createCategory(this, name, null);
});

When(
  'I create a sub-category named {string} under the main category',
  async function (this: M02World, name: string) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    state(this).lastResponse = await createCategory(this, name, main.id);
  },
);

When(
  'I create a category named {string} under the sub-category',
  async function (this: M02World, name: string) {
    const sub = state(this).subCategory;
    assert.ok(sub, 'Sub-category fixture is missing');
    state(this).lastResponse = await createCategory(this, name, sub.id);
  },
);

When(
  'I rename the main category to {string} with null parentId',
  async function (this: M02World, newName: string) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    state(this).lastResponse = await updateCategoryById(this, main.id, newName, null);
  },
);

When('I delete the main category', async function (this: M02World) {
  const main = state(this).mainCategory;
  assert.ok(main, 'Main category fixture is missing');
  state(this).lastResponse = await deleteCategoryById(this, main.id);
});

When('I search categories with query {string}', async function (this: M02World, query: string) {
  state(this).lastResponse = await searchCategories(this, query);
});

When('I fetch category ID {int}', async function (this: M02World, id: number) {
  state(this).lastResponse = await getCategoryById(this, id);
});

Then(
  'the category creation response has status {int}, success {word}, and message {string}',
  function (this: M02World, expectedStatus: number, expectedSuccessWord: string, expectedMessage: string) {
    const res = state(this).lastResponse;
    assert.ok(res, 'Category creation response is missing');
    const expectedSuccess = expectedSuccessWord === 'true';
    assert.equal(
      res.status,
      expectedStatus,
      `Expected HTTP ${expectedStatus}, got ${res.status}. Body: ${JSON.stringify(res.body)}`,
    );
    assert.equal(
      res.body?.success,
      expectedSuccess,
      `Expected success=${expectedSuccess}, got ${JSON.stringify(res.body)}`,
    );
    assert.equal(
      res.body?.message,
      expectedMessage,
      `Expected message="${expectedMessage}", got ${JSON.stringify(res.body)}`,
    );
  },
);

Then(
  'the category creation response has status {int} and success {word}',
  function (this: M02World, expectedStatus: number, expectedSuccessWord: string) {
    const res = state(this).lastResponse;
    assert.ok(res, 'Category creation response is missing');
    const expectedSuccess = expectedSuccessWord === 'true';
    assert.equal(
      res.status,
      expectedStatus,
      `Expected HTTP ${expectedStatus}, got ${res.status}. Body: ${JSON.stringify(res.body)}`,
    );
    assert.equal(
      res.body?.success,
      expectedSuccess,
      `Expected success=${expectedSuccess}, got ${JSON.stringify(res.body)}`,
    );
  },
);

Then(
  'the category response has status {int}, success {word}, and message {string}',
  function (this: M02World, expectedStatus: number, expectedSuccessWord: string, expectedMessage: string) {
    const res = state(this).lastResponse;
    assert.ok(res, 'Category response is missing');
    const expectedSuccess = expectedSuccessWord === 'true';
    assert.equal(
      res.status,
      expectedStatus,
      `Expected HTTP ${expectedStatus}, got ${res.status}. Body: ${JSON.stringify(res.body)}`,
    );
    assert.equal(
      res.body?.success,
      expectedSuccess,
      `Expected success=${expectedSuccess}, got ${JSON.stringify(res.body)}`,
    );
    assert.equal(
      res.body?.message,
      expectedMessage,
      `Expected message="${expectedMessage}", got ${JSON.stringify(res.body)}`,
    );
  },
);

Then(
  'the response error for field {string} is {string}',
  function (this: M02World, field: string, expectedError: string) {
    const res = state(this).lastResponse;
    assert.ok(res, 'Category creation response is missing');
    assert.equal(
      res.body?.errors?.[field],
      expectedError,
      `Expected errors.${field}="${expectedError}", got actual body: ${JSON.stringify(res.body)}`,
    );
  },
);

Then('the category response omits the data field', function (this: M02World) {
  const res = state(this).lastResponse;
  assert.ok(res, 'Category response is missing');
  const hasData = Object.prototype.hasOwnProperty.call(res.body ?? {}, 'data');
  assert.equal(
    hasData,
    false,
    `Expected response to omit "data" field, got actual body: ${JSON.stringify(res.body)}`,
  );
});

Then(
  'the created category has name {string} and null parentId',
  function (this: M02World, expectedName: string) {
    const data = state(this).lastResponse?.body?.data;
    assert.ok(
      data && typeof data === 'object',
      `Expected data object, got ${JSON.stringify(state(this).lastResponse?.body)}`,
    );
    assert.equal(typeof data.id, 'number', `Expected numeric data.id, got ${JSON.stringify(data.id)}`);
    assert.equal(data.name, expectedName);
    assert.equal(data.parentId, null);
  },
);

Then(
  'the created category has name {string} and parentId equal to the main category ID',
  function (this: M02World, expectedName: string) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    const data = state(this).lastResponse?.body?.data;
    assert.ok(
      data && typeof data === 'object',
      `Expected data object, got ${JSON.stringify(state(this).lastResponse?.body)}`,
    );
    assert.equal(typeof data.id, 'number', `Expected numeric data.id, got ${JSON.stringify(data.id)}`);
    assert.equal(data.name, expectedName);
    assert.equal(data.parentId, main.id);
  },
);

Then(
  'the updated category matches the main category ID with name {string}',
  function (this: M02World, expectedName: string) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    const data = state(this).lastResponse?.body?.data;
    assert.ok(
      data && typeof data === 'object',
      `Expected data object, got ${JSON.stringify(state(this).lastResponse?.body)}`,
    );
    assert.equal(data.id, main.id);
    assert.equal(data.name, expectedName);
  },
);

Then(
  'fetching the created category by ID returns status 200 with name {string} and null parentId',
  async function (this: M02World, expectedName: string) {
    const newId = state(this).lastResponse?.body?.data?.id;
    assert.equal(typeof newId, 'number', 'Created category numeric ID is missing');
    const getRes = await getCategoryById(this, newId);
    assert.equal(
      getRes.status,
      200,
      `Expected GET HTTP 200 for category ${newId}, got ${getRes.status}: ${JSON.stringify(getRes.body)}`,
    );
    assert.equal(getRes.body?.success, true);
    assert.equal(getRes.body?.data?.name, expectedName);
    assert.equal(getRes.body?.data?.parentId, null);
  },
);

Then(
  'fetching the created category by ID returns status 200 with name {string} and parentId equal to the main category ID',
  async function (this: M02World, expectedName: string) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    const newId = state(this).lastResponse?.body?.data?.id;
    assert.equal(typeof newId, 'number', 'Created category numeric ID is missing');
    const getRes = await getCategoryById(this, newId);
    assert.equal(
      getRes.status,
      200,
      `Expected GET HTTP 200 for category ${newId}, got ${getRes.status}: ${JSON.stringify(getRes.body)}`,
    );
    assert.equal(getRes.body?.success, true);
    assert.equal(getRes.body?.data?.name, expectedName);
    assert.equal(getRes.body?.data?.parentId, main.id);
  },
);

Then(
  'fetching the main category by ID returns status 200 with name {string} and null parentId',
  async function (this: M02World, expectedName: string) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    const getRes = await getCategoryById(this, main.id);
    assert.equal(
      getRes.status,
      200,
      `Expected GET HTTP 200 for category ${main.id}, got ${getRes.status}: ${JSON.stringify(getRes.body)}`,
    );
    assert.equal(getRes.body?.success, true);
    assert.equal(getRes.body?.data?.id, main.id);
    assert.equal(getRes.body?.data?.name, expectedName);
    assert.equal(getRes.body?.data?.parentId, null);
  },
);

Then(
  'fetching the main category by ID returns status 200 with name {string}',
  async function (this: M02World, expectedName: string) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    const getRes = await getCategoryById(this, main.id);
    assert.equal(
      getRes.status,
      200,
      `Expected GET HTTP 200 for category ${main.id}, got ${getRes.status}: ${JSON.stringify(getRes.body)}`,
    );
    assert.equal(getRes.body?.success, true);
    assert.equal(getRes.body?.data?.id, main.id);
    assert.equal(getRes.body?.data?.name, expectedName);
  },
);

Then(
  'fetching the main category by ID returns status 404, success false, and message {string}',
  async function (this: M02World, expectedMessage: string) {
    const main = state(this).mainCategory;
    assert.ok(main, 'Main category fixture is missing');
    const getRes = await getCategoryById(this, main.id);
    assert.equal(
      getRes.status,
      404,
      `Expected GET HTTP 404 for deleted category ${main.id}, got ${getRes.status}: ${JSON.stringify(getRes.body)}`,
    );
    assert.equal(getRes.body?.success, false);
    assert.equal(
      getRes.body?.message,
      expectedMessage,
      `Expected message="${expectedMessage}", got ${JSON.stringify(getRes.body)}`,
    );
  },
);

Then(
  'the category search results contain exactly {string} and {string} with totalElements {int}',
  function (this: M02World, expected1: string, expected2: string, expectedTotal: number) {
    const data = state(this).lastResponse?.body?.data;
    assert.ok(
      data && typeof data === 'object',
      `Expected data object, got ${JSON.stringify(state(this).lastResponse?.body)}`,
    );
    assert.equal(
      data.totalElements,
      expectedTotal,
      `Expected totalElements=${expectedTotal}, got ${JSON.stringify(data)}`,
    );
    const content = Array.isArray(data.content) ? data.content : [];
    const names = content.map((item: Record<string, unknown>) => String(item.name)).sort();
    const expectedNames = [expected1, expected2].sort();
    assert.deepEqual(
      names,
      expectedNames,
      `Expected search results to contain exactly ${JSON.stringify(expectedNames)}, got ${JSON.stringify(names)}`,
    );
  },
);
