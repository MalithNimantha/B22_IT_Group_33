import { Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { type M01World, state, note } from './batch_01_helpers';

function check(w: M01World, id: string, expected: unknown, actual: unknown, passed: boolean): void {
  state(w).checks.push({ id, expected, actual, passed });
}
Then('M01-API-005 assertion 1.1 checks the response envelope', function (this: M01World) {
  const r = state(this).values.response;
  check(this, '1.1', { status: 200, success: true, message: 'In-stock plants retrieved successfully' },
    { status: r.status, success: r.body?.success, message: r.body?.message },
    r.status === 200 && r.body?.success === true &&
    r.body?.message === 'In-stock plants retrieved successfully');
});
Then('M01-API-005 assertion 1.2 checks options and order', function (this: M01World) {
  const s = state(this), rows: any[] = s.values.response.body?.data ?? [];
  const expected = [
    { id: s.values.peace.id, name: 'Peace Lily', quantity: 1, price: 400 },
    { id: s.values.snake.id, name: 'Snake Plant', quantity: 10, price: 500 },
  ];
  check(this, '1.2', expected, rows, rows.length === 2 && expected.every((e, i) =>
    rows[i].id === e.id && rows[i].name === e.name && rows[i].quantity === e.quantity &&
    Number(rows[i].price) === e.price) && !rows.some(x => x.id === s.values.aloe.id));
});
Then('M01-API-005 assertion 1.3 checks exact labels', function (this: M01World) {
  const rows: any[] = state(this).values.response.body?.data ?? [];
  const actual = rows.map(x => x.label);
  const expected = ['Peace Lily (Stock: 1)', 'Snake Plant (Stock: 10)'];
  check(this, '1.3', expected, actual, actual.length === 2 &&
    actual[0] === expected[0] && actual[1] === expected[1]);
});
Then('M01-API-006 assertion 1.1 checks HTTP 400 envelope', function (this: M01World) {
  const r = state(this).values.response, b = r.body;
  const actual = { status: r.status, success: b?.success, message: b?.message,
    dataPresent: Object.prototype.hasOwnProperty.call(b ?? {}, 'data') };
  check(this, '1.1', { status: 400, success: false, messageType: 'string', dataPresent: false },
    actual, actual.status === 400 && actual.success === false &&
    typeof actual.message === 'string' && actual.dataPresent === false);
});
Then('M01-API-006 assertion 1.2 checks quantity error', function (this: M01World) {
  const actual = state(this).values.response.body?.errors?.quantity;
  check(this, '1.2', 'Quantity must be greater than 0', actual,
    actual === 'Quantity must be greater than 0');
});
Then('M01-API-006 assertion 2.1 checks unchanged stock', function (this: M01World) {
  const r = state(this).values.plantAfter;
  check(this, '2.1', { status: 200, quantity: 10 },
    { status: r.status, quantity: r.body?.data?.quantity },
    r.status === 200 && r.body?.data?.quantity === 10);
});
Then('M01-API-006 assertion 3.1 checks no sale', function (this: M01World) {
  const r = state(this).values.salesAfter, d = r.body?.data;
  check(this, '3.1', { status: 200, totalElements: 0, content: [] },
    { status: r.status, data: d }, r.status === 200 && d?.totalElements === 0 &&
    Array.isArray(d.content) && d.content.length === 0);
});
for (const id of ['007','008']) {
  const quantity = id === '007' ? 1 : 2;
  const remaining = 10 - quantity;
  const total = 500 * quantity;
  Then('M01-API-' + id + ' assertion 1.1 checks HTTP 201', function (this: M01World) {
    const r = state(this).values.response;
    check(this, '1.1', { status: 201, success: true },
      { status: r.status, success: r.body?.success }, r.status === 201 && r.body?.success === true);
  });
  Then('M01-API-' + id + ' assertion 1.2 checks success message', function (this: M01World) {
    const actual = state(this).values.response.body?.message;
    check(this, '1.2', 'Sale completed successfully', actual,
      actual === 'Sale completed successfully');
  });
  Then('M01-API-' + id + ' assertion 1.3 checks sale details', function (this: M01World) {
    const s = state(this), d = s.values.response.body?.data;
    const expected = { plantId: s.values.snake.id, plantName: 'Snake Plant', quantity,
      unitPrice: 500, totalPrice: total, customer: 'Admin', customerType: 'ADMIN' };
    check(this, '1.3', expected, d, Number.isInteger(d?.id) && d.id > 0 &&
      d.plantId === expected.plantId && d.plantName === expected.plantName &&
      d.quantity === quantity && Number(d.unitPrice) === 500 &&
      Number(d.totalPrice) === total && d.customer === 'Admin' && d.customerType === 'ADMIN');
  });
  Then('M01-API-' + id + ' assertion 2.1 checks remaining stock', function (this: M01World) {
    const r = state(this).values.plantAfter;
    check(this, '2.1', { status: 200, quantity: remaining },
      { status: r.status, quantity: r.body?.data?.quantity },
      r.status === 200 && r.body?.data?.quantity === remaining);
  });
  Then('M01-API-' + id + ' assertion 3.1 checks one sale', function (this: M01World) {
    const s = state(this), r = s.values.salesAfter, d = r.body?.data;
    const rows: any[] = d?.content ?? [], sale = rows[0];
    check(this, '3.1', { status: 200, totalElements: 1,
      plantId: s.values.snake.id, quantity, customer: 'Admin', totalPrice: total },
    { status: r.status, data: d },
    r.status === 200 && d?.totalElements === 1 && rows.length === 1 &&
    sale?.plantId === s.values.snake.id && sale?.quantity === quantity &&
    sale?.customer === 'Admin' && Number(sale?.totalPrice) === total);
  });
}
Then('M01-API-007 assertion 1.4 checks UTC soldDate', function (this: M01World) {
  const value = state(this).values.response.body?.data?.soldDate;
  check(this, '1.4', 'ISO 8601 UTC timestamp ending in Z', value,
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T.+Z$/.test(value) &&
    !Number.isNaN(Date.parse(value)));
});
Then('M01-API-009 assertion 2.1 checks one success and one stock rejection', function (this: M01World) {
  const s = state(this), workers: any[] = s.values.workers ?? [];
  const winner = workers.find(x => x.httpStatus === 201);
  const loser = workers.find(x => x.httpStatus === 400);
  const expected = { overlap: true, statuses: [201, 400],
    successMessage: 'Sale completed successfully', stockError: 'Only 2 items available in stock' };
  const actual = { overlap: s.values.overlap, workers };
  check(this, '2.1', expected, actual, s.values.overlap === true &&
    workers.length === 2 && workers.filter(x => x.httpStatus === 201).length === 1 &&
    workers.filter(x => x.httpStatus === 400).length === 1 &&
    winner?.response?.success === true &&
    winner.response.message === 'Sale completed successfully' &&
    loser?.response?.success === false &&
    (loser.response.message === expected.stockError ||
      Object.values(loser.response.errors ?? {}).includes(expected.stockError)));
});
Then('M01-API-009 assertion 2.2 checks the successful sale', function (this: M01World) {
  const s = state(this), winner = (s.values.workers as any[]).find(x => x.httpStatus === 201);
  const d = winner?.response?.data;
  const expected = { plantId: s.values.aloe.id, quantity: 3, unitPrice: 300,
    totalPrice: 900, customer: 'Admin', customerType: 'ADMIN' };
  check(this, '2.2', expected, d, d?.plantId === expected.plantId && d?.quantity === 3 &&
    Number(d?.unitPrice) === 300 && Number(d?.totalPrice) === 900 &&
    d?.customer === 'Admin' && d?.customerType === 'ADMIN');
});
Then('M01-API-009 assertion 3.1 checks final stock 2', function (this: M01World) {
  const r = state(this).values.plantAfter;
  check(this, '3.1', { status: 200, quantity: 2 },
    { status: r.status, quantity: r.body?.data?.quantity },
    r.status === 200 && r.body?.data?.quantity === 2);
});
Then('M01-API-009 assertion 4.1 checks one corresponding sale', function (this: M01World) {
  const s = state(this), r = s.values.salesAfter, d = r.body?.data;
  const rows: any[] = d?.content ?? [], sale = rows[0];
  check(this, '4.1', { status: 200, totalElements: 1, plantId: s.values.aloe.id,
    quantity: 3, customer: 'Admin' }, { status: r.status, data: d },
    r.status === 200 && d?.totalElements === 1 && rows.length === 1 &&
    sale?.plantId === s.values.aloe.id && sale?.quantity === 3 && sale?.customer === 'Admin');
});
Then('M01-API-010 assertion 1.1 checks the response envelope', function (this: M01World) {
  const r = state(this).values.response;
  check(this, '1.1', { status: 200, success: true,
    message: 'Purchase details retrieved successfully' },
    { status: r.status, success: r.body?.success, message: r.body?.message },
    r.status === 200 && r.body?.success === true &&
    r.body?.message === 'Purchase details retrieved successfully');
});
Then('M01-API-010 assertion 1.2 checks identity, price and stock', function (this: M01World) {
  const s = state(this), d = s.values.response.body?.data;
  const expected = { plantId: s.values.snake.id, plantName: 'Snake Plant',
    unitPrice: 500, availableStock: 10, outOfStock: false };
  check(this, '1.2', expected, d, d?.plantId === expected.plantId &&
    d?.plantName === expected.plantName && Number(d?.unitPrice) === 500 &&
    d?.availableStock === 10 && d?.outOfStock === false);
});
Then(/^all (M01-API-00[5-9]|M01-API-010) assertions are satisfied$/,
  async function (this: M01World, id: string) {
    const checks = state(this).checks;
    await note(this, { caseId: id, assertionResults: checks });
    assert.ok(checks.length > 0, 'No assertions were evaluated');
    assert.ok(checks.every(x => x.passed),
      id + ' failed assertions: ' + checks.filter(x => !x.passed).map(x => x.id).join(', '));
  });
