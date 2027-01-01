import { Given, When, After } from '@cucumber/cucumber';
import { setTimeout as delay } from 'node:timers/promises';
import {
  Blocked, type M01World, admin, client, emptySales, plant, adminSale,
  purchase, sales, state, api, ok, cleanup, note,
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
After({ tags: '@batch01' }, async function (this: M01World) {
  try { await cleanup(this); }
  catch (error) {
    await note(this, { classification: 'Fixture cleanup error', error: String(error) });
    return 'pending';
  }
});
Given('M01-API-001 has an empty sales list and authenticated client_qa01', { timeout: 20000 }, function (this: M01World) {
  return prepare(this, async () => { await admin(this); await emptySales(this); await client(this, 'client_qa01'); });
});
Given('M01-API-001 has Snake Plant and Aloe Vera with exact sales', function (this: M01World) {
  return prepare(this, async () => {
    const s = state(this);
    const snake = await plant(this, 'Snake Plant', 500, 10);
    const aloe = await plant(this, 'Aloe Vera', 300, 10);
    const a = await adminSale(this, snake.id, 2);
    await delay(1100);
    const b = await purchase(this, aloe.id, 3);
    s.values.saleA = a; s.values.purchaseB = b;
    const list = await sales(this);
    if (list.totalElements !== 2) throw new Blocked('The fixture requires exactly two sales');
    if (!(new Date(b.sale.soldDate).getTime() > new Date(a.soldDate).getTime()))
      throw new Blocked('Client purchase timestamp is not later than Admin sale');
  });
});
When('I request the Admin sales list without query parameters', async function (this: M01World) {
  state(this).values.response = await api(this, 'GET', '/api/admin/sales', state(this).admin);
});
Given('M01-API-002 has a Jade Plant sale at 400 and current price 650', function (this: M01World) {
  return prepare(this, async () => {
    await admin(this);
    const prior = await sales(this, '/api/admin/sales?search=Jade%20Plant');
    if (prior.totalElements !== 0) throw new Blocked('A Jade Plant sale already exists');
    const jade = await plant(this, 'Jade Plant', 400, 10);
    const original = await adminSale(this, jade.id, 2);
    state(this).values.jadeSale = original;
    const afterSale = ok(await api(this, 'GET', '/api/admin/plants/' + jade.id, state(this).admin), 200, 'Read Jade Plant');
    if (afterSale.quantity !== 8) throw new Blocked('Jade Plant stock is not 8 after sale');
    const updated = ok(await api(this, 'PUT', '/api/admin/plants/' + jade.id, state(this).admin,
      { name: 'Jade Plant', categoryId: jade.categoryId, price: 650, quantity: 8 }), 200, 'Update Jade Plant price');
    if (Number(updated.price) !== 650 || updated.quantity !== 8)
      throw new Blocked('Jade Plant update did not establish price 650 and stock 8');
  });
});
When('I request Admin sales with search Jade Plant', async function (this: M01World) {
  state(this).values.response = await api(this, 'GET',
    '/api/admin/sales?search=Jade%20Plant', state(this).admin);
});
Given('M01-API-003 has Admin access', function (this: M01World) {
  return prepare(this, () => admin(this));
});
When('I request Admin sales with reversed workbook dates', async function (this: M01World) {
  state(this).values.response = await api(this, 'GET',
    '/api/admin/sales?soldFrom=2026-11-20&soldTo=2026-11-10', state(this).admin);
});
Given('M01-API-004 has an empty sales list and authenticated client_qa02', { timeout: 20000 }, function (this: M01World) {
  return prepare(this, async () => { await admin(this); await emptySales(this); await client(this, 'client_qa02'); });
});
Given('M01-API-004 has one Boston Fern purchase and stock 7', function (this: M01World) {
  return prepare(this, async () => {
    const s = state(this);
    const prior = ok(await api(this, 'GET', '/api/client/purchases', s.client), 200, 'Read Client purchases');
    if (prior.totalElements !== 0) throw new Blocked('Client purchase history must be empty');
    const fern = await plant(this, 'Boston Fern', 250, 10);
    const transaction = await purchase(this, fern.id, 3);
    s.values.fern = fern; s.values.transaction = transaction;
    const current = ok(await api(this, 'GET', '/api/admin/plants/' + fern.id, s.admin), 200, 'Read Boston Fern stock');
    const all = await sales(this);
    const history = ok(await api(this, 'GET', '/api/client/purchases', s.client), 200, 'Read Client purchases');
    if (current.quantity !== 7 || all.totalElements !== 1 || history.totalElements !== 1 ||
      Number(transaction.sale.unitPrice) !== 250 || Number(transaction.sale.totalPrice) !== 750)
      throw new Blocked('Exact pre-delete fixture unavailable: stock=' + current.quantity +
        ', sales=' + all.totalElements + ', purchases=' + history.totalElements +
        '; possible BUG-M01-01 dependency');
  });
});
When('I delete that sale and read plant, sales and Client purchases', async function (this: M01World) {
  const s = state(this), id = s.values.transaction.sale.id, plantId = s.values.fern.id;
  s.values.deleted = await api(this, 'DELETE', '/api/admin/sales/' + id, s.admin);
  s.values.plantAfter = await api(this, 'GET', '/api/admin/plants/' + plantId, s.admin);
  s.values.salesAfter = await api(this, 'GET', '/api/admin/sales', s.admin);
  s.values.historyAfter = await api(this, 'GET', '/api/client/purchases', s.client);
});
