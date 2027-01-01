import { Given, When, After } from '@cucumber/cucumber';
import { request } from 'playwright';
import {
  Blocked, type M01World, admin, emptySales, plant, sales, state,
  api, ok, cleanup, note, seededClient,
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
After({ tags: '@batch02' }, async function (this: M01World) {
  try { await cleanup(this); }
  catch (error) {
    await note(this, { classification: 'Fixture cleanup error', error: String(error) });
    return 'pending';
  }
});
Given('M01-API-005 has exactly Aloe Vera stock 0, Snake Plant stock 10 and Peace Lily stock 1',
  function (this: M01World) {
    return prepare(this, async () => {
      await admin(this);
      const before = ok(await api(this, 'GET', '/api/admin/plants?size=100',
        state(this).admin), 200, 'Read all plants');
      if (before.totalElements !== 0)
        throw new Blocked('Exact three-plant fixture requires zero pre-existing plants');
      const s = state(this);
      s.values.aloe = await plant(this, 'Aloe Vera', 300, 0);
      s.values.snake = await plant(this, 'Snake Plant', 500, 10);
      s.values.peace = await plant(this, 'Peace Lily', 400, 1);
      const after = ok(await api(this, 'GET', '/api/admin/plants?size=100',
        s.admin), 200, 'Verify exact plants');
      const rows: any[] = after.content ?? [];
      if (after.totalElements !== 3 || rows.length !== 3 ||
        !rows.some(x => x.id === s.values.aloe.id && x.quantity === 0 && Number(x.price) === 300) ||
        !rows.some(x => x.id === s.values.snake.id && x.quantity === 10 && Number(x.price) === 500) ||
        !rows.some(x => x.id === s.values.peace.id && x.quantity === 1 && Number(x.price) === 400))
        throw new Blocked('Three-plant fixture verification failed');
    });
  });
When('I request the in-stock plant options', async function (this: M01World) {
  state(this).values.response = await api(this, 'GET', '/api/admin/plants/in-stock', state(this).admin);
});
for (const id of ['006','007','008']) {
  Given('M01-API-' + id + ' has Snake Plant price 500 stock 10 and no sales',
    function (this: M01World) {
      return prepare(this, async () => {
        await admin(this);
        await emptySales(this);
        state(this).values.snake = await plant(this, 'Snake Plant', 500, 10);
      });
    });
  const quantity = id === '006' ? 0 : id === '007' ? 1 : 2;
  When('I sell quantity ' + quantity + ' and inspect Snake Plant and its Admin sales',
    async function (this: M01World) {
      const s = state(this), plantId = s.values.snake.id;
      s.values.response = await api(this, 'POST', '/api/admin/sales',
        s.admin, { plantId, quantity });
      if (s.values.response.body?.data?.id) s.saleIds.push(s.values.response.body.data.id);
      s.values.plantAfter = await api(this, 'GET', '/api/admin/plants/' + plantId, s.admin);
      s.values.salesAfter = await api(this, 'GET',
        '/api/admin/sales?search=Snake%20Plant&customerType=ADMIN', s.admin);
      for (const row of s.values.salesAfter.body?.data?.content ?? []) {
        if (row.plantId === plantId && !s.saleIds.includes(row.id)) s.saleIds.push(row.id);
      }
    });
}
Given('M01-API-009 has Aloe Vera price 300 stock 5 and no matching sale',
  function (this: M01World) {
    return prepare(this, async () => {
      await admin(this);
      await emptySales(this);
      const prior = await sales(this, '/api/admin/sales?search=Aloe%20Vera&customerType=ADMIN');
      if (prior.totalElements !== 0) throw new Blocked('An Aloe Vera Admin sale already exists');
      state(this).values.aloe = await plant(this, 'Aloe Vera', 300, 5);
    });
  });
When('two independent Admin requests sell quantity 3 at the same time',
  async function (this: M01World) {
    const s = state(this), plantId = s.values.aloe.id;
    const baseURL = process.env.BASE_URL || 'http://localhost:8083';
    const first = await request.newContext({ baseURL });
    const second = await request.newContext({ baseURL });
    let release: () => void = () => {};
    const barrier = new Promise<void>(resolve => { release = resolve; });
    const worker = async (label: string, context: typeof first) => {
      await barrier;
      const startUtc = new Date().toISOString(), startMs = performance.now();
      const response = await context.post('/api/admin/sales', {
        headers: { Authorization: 'Bearer ' + s.admin },
        data: { plantId, quantity: 3 },
      });
      const body = await response.json();
      const endMs = performance.now(), endUtc = new Date().toISOString();
      return { worker: label, request: { method: 'POST', path: '/api/admin/sales',
        body: { plantId, quantity: 3 }, authentication: 'Bearer [redacted]' },
        startUtc, endUtc, startMs, endMs, httpStatus: response.status(), response: body };
    };
    try {
      const a = worker('A', first), b = worker('B', second);
      release();
      s.values.workers = await Promise.all([a, b]);
      for (const x of s.values.workers) {
        if (x.response?.data?.id && !s.saleIds.includes(x.response.data.id))
          s.saleIds.push(x.response.data.id);
      }
      s.values.overlap = s.values.workers[0].startMs < s.values.workers[1].endMs &&
        s.values.workers[1].startMs < s.values.workers[0].endMs;
      await note(this, { purpose: 'Concurrent Admin requests and responses',
        clientSideOverlap: s.values.overlap, workers: s.values.workers });
    } finally {
      await first.dispose();
      await second.dispose();
    }
  });
When('I inspect Aloe Vera stock and matching Admin sales', async function (this: M01World) {
  const s = state(this), plantId = s.values.aloe.id;
  s.values.plantAfter = await api(this, 'GET', '/api/admin/plants/' + plantId, s.admin);
  s.values.salesAfter = await api(this, 'GET',
    '/api/admin/sales?search=Aloe%20Vera&customerType=ADMIN', s.admin);
  for (const row of s.values.salesAfter.body?.data?.content ?? []) {
    if (row.plantId === plantId && !s.saleIds.includes(row.id)) s.saleIds.push(row.id);
  }
});
Given('M01-API-010 uses the authorized seeded Client substitution and Snake Plant price 500 stock 10',
  function (this: M01World) {
    return prepare(this, async () => {
      await admin(this);
      await seededClient(this, 'M01-API-010', 'client_qa01');
      state(this).values.snake = await plant(this, 'Snake Plant', 500, 10);
      await note(this, { purpose: 'Identity-independent authorized substitution',
        workbookClient: 'client_qa01', actualClient: 'user', caseId: 'M01-API-010' });
    });
  });
When("I request that plant's Client buy-info", async function (this: M01World) {
  const s = state(this);
  s.values.response = await api(this, 'GET',
    '/api/client/plants/' + s.values.snake.id + '/buy-info', s.client);
});

