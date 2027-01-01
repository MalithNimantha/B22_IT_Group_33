import { Given, When, After } from '@cucumber/cucumber';
import { request } from 'playwright';
import {
  Blocked, type M01World, admin, client, seededClient, emptySales, plant,
  state, api, ok, cleanup, note,
} from './batch_01_helpers';

async function prepare(w: M01World, action: () => Promise<void>): Promise<'pending'|void> {
  try { await action(); }
  catch (error) {
    if (error instanceof Blocked) {
      await note(w, { classification: 'Blocked', precondition: error.message });
      return 'pending';
    }
    throw error;
  }
}
After({ tags: '@batch03' }, async function (this: M01World) {
  try { await cleanup(this); }
  catch (error) {
    await note(this, { classification: 'Fixture cleanup error', error: String(error) });
    return 'pending';
  }
});
for (const id of ['011','012']) {
  Given('M01-API-' + id + ' has authenticated client_qa01 and Snake Plant stock 10',
    { timeout: 20000 }, function (this: M01World) {
      return prepare(this, async () => {
        await admin(this);
        await emptySales(this);
        await client(this, 'client_qa01');
        state(this).values.snake = await plant(this, 'Snake Plant', 500, 10);
      });
    });
}
for (const id of ['013','014']) {
  const stock = id === '013' ? 10 : 0;
  Given('M01-API-' + id + ' has authorized seeded Client and Snake Plant stock ' + stock,
    function (this: M01World) {
      return prepare(this, async () => {
        await admin(this);
        await emptySales(this);
        await seededClient(this, 'M01-API-' + id, 'client_qa01');
        state(this).values.snake = await plant(this, 'Snake Plant', 500, stock);
        await note(this, { purpose: 'Identity-independent authorized substitution',
          caseId: 'M01-API-' + id, workbookClient: 'client_qa01', actualClient: 'user' });
      });
    });
}
for (const [id, quantity] of [['011',9],['012',10],['013',11],['014',1]] as const) {
  When('that Client purchases quantity ' + quantity + ' and I inspect stock and Client sales',
    async function (this: M01World) {
      const s = state(this), plantId = s.values.snake.id;
      s.values.response = await api(this, 'POST', '/api/client/purchases',
        s.client, { plantId, quantity });
      s.values.plantAfter = await api(this, 'GET', '/api/admin/plants/' + plantId, s.admin);
      s.values.salesAfter = await api(this, 'GET',
        '/api/admin/sales?search=Snake%20Plant&customerType=CLIENT', s.admin);
      for (const row of s.values.salesAfter.body?.data?.content ?? []) {
        if (row.plantId === plantId && !s.saleIds.includes(row.id)) s.saleIds.push(row.id);
      }
    });
}
Given('M01-API-015 has distinct authenticated Clients and Snake Plant stock 5',
  { timeout: 20000 }, function (this: M01World) {
    return prepare(this, async () => {
      await admin(this);
      await emptySales(this);
      await client(this, 'client_qa01');
      const first = state(this).client;
      await client(this, 'client_qa02');
      const second = state(this).client;
      if (!first || !second || first === second)
        throw new Blocked('Two distinct authenticated Client tokens are required');
      state(this).values.clients = [
        { username: 'client_qa01', token: first },
        { username: 'client_qa02', token: second },
      ];
      state(this).values.snake = await plant(this, 'Snake Plant', 500, 5);
    });
  });
When('both Clients concurrently purchase quantity 3', async function (this: M01World) {
  const s = state(this), plantId = s.values.snake.id;
  const baseURL = process.env.BASE_URL || 'http://localhost:8083';
  const first = await request.newContext({ baseURL });
  const second = await request.newContext({ baseURL });
  let release: () => void = () => {};
  const barrier = new Promise<void>(resolve => { release = resolve; });
  const worker = async (clientInfo: {username:string;token:string}, context: typeof first) => {
    await barrier;
    const startUtc = new Date().toISOString(), startMs = performance.now();
    const response = await context.post('/api/client/purchases', {
      headers: { Authorization: 'Bearer ' + clientInfo.token },
      data: { plantId, quantity: 3 },
    });
    const body = await response.json();
    const endMs = performance.now(), endUtc = new Date().toISOString();
    return { client: clientInfo.username, request: { method: 'POST',
      path: '/api/client/purchases', body: { plantId, quantity: 3 },
      authentication: 'Bearer [redacted]' },
      startUtc, endUtc, startMs, endMs, httpStatus: response.status(), response: body };
  };
  try {
    const a = worker(s.values.clients[0], first);
    const b = worker(s.values.clients[1], second);
    release();
    s.values.workers = await Promise.all([a, b]);
    s.values.overlap = s.values.workers[0].startMs < s.values.workers[1].endMs &&
      s.values.workers[1].startMs < s.values.workers[0].endMs;
    await note(this, { purpose: 'Distinct Client concurrent requests and responses',
      clientSideOverlap: s.values.overlap, workers: s.values.workers });
  } finally {
    await first.dispose();
    await second.dispose();
  }
});
When('I inspect stock and Client sales after both purchases', async function (this: M01World) {
  const s = state(this), plantId = s.values.snake.id;
  s.values.plantAfter = await api(this, 'GET', '/api/admin/plants/' + plantId, s.admin);
  s.values.salesAfter = await api(this, 'GET',
    '/api/admin/sales?search=Snake%20Plant&customerType=CLIENT', s.admin);
  for (const row of s.values.salesAfter.body?.data?.content ?? []) {
    if (row.plantId === plantId && !s.saleIds.includes(row.id)) s.saleIds.push(row.id);
  }
});
Given('M01-API-016 has Admin token and Snake Plant stock 10',
  function (this: M01World) {
    return prepare(this, async () => {
      await admin(this);
      await emptySales(this);
      state(this).values.snake = await plant(this, 'Snake Plant', 500, 10);
    });
  });
When('I submit a Client purchase with the Admin token and inspect stock and sales',
  async function (this: M01World) {
    const s = state(this), plantId = s.values.snake.id;
    s.values.response = await api(this, 'POST', '/api/client/purchases',
      s.admin, { plantId, quantity: 1 });
    s.values.plantAfter = await api(this, 'GET', '/api/admin/plants/' + plantId, s.admin);
    s.values.salesAfter = await api(this, 'GET',
      '/api/admin/sales?search=Snake%20Plant', s.admin);
    for (const row of s.values.salesAfter.body?.data?.content ?? []) {
      if (row.plantId === plantId && !s.saleIds.includes(row.id)) s.saleIds.push(row.id);
    }
  });
