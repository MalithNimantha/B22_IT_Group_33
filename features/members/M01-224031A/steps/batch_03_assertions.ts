import { Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { type M01World, state, note } from './batch_01_helpers';

function check(w: M01World, id: string, expected: unknown, actual: unknown, passed: boolean): void {
  state(w).checks.push({ id, expected, actual, passed });
}
for (const [id, quantity] of [['011',9],['012',10]] as const) {
  const total = quantity * 500, stock = 10 - quantity;
  Then('M01-API-' + id + ' assertion 1.1 checks HTTP 201', function (this: M01World) {
    const r = state(this).values.response;
    check(this, '1.1', { status: 201, success: true },
      { status: r.status, success: r.body?.success }, r.status === 201 && r.body?.success === true);
  });
  Then('M01-API-' + id + ' assertion 1.2 checks success message', function (this: M01World) {
    const actual = state(this).values.response.body?.message;
    check(this, '1.2', 'Purchase completed successfully.', actual,
      actual === 'Purchase completed successfully.');
  });
  Then('M01-API-' + id + ' assertion 1.3 checks purchase details', function (this: M01World) {
    const s = state(this), d = s.values.response.body?.data;
    const expected = { plantId: s.values.snake.id, plantName: 'Snake Plant',
      quantity, unitPrice: 500, totalPrice: total };
    check(this, '1.3', expected, d, Number.isInteger(d?.id) && d.id > 0 &&
      d.plantId === expected.plantId && d.plantName === 'Snake Plant' &&
      d.quantity === quantity && Number(d.unitPrice) === 500 &&
      Number(d.totalPrice) === total);
  });
  Then('M01-API-' + id + ' assertion 2.1 checks stock ' + stock, function (this: M01World) {
    const r = state(this).values.plantAfter;
    check(this, '2.1', { status: 200, quantity: stock },
      { status: r.status, quantity: r.body?.data?.quantity },
      r.status === 200 && r.body?.data?.quantity === stock);
  });
  Then('M01-API-' + id + ' assertion 3.1 checks one Client sale', function (this: M01World) {
    const s = state(this), r = s.values.salesAfter, d = r.body?.data;
    const rows: any[] = d?.content ?? [], sale = rows[0];
    check(this, '3.1', { status: 200, totalElements: 1, plantId: s.values.snake.id,
      quantity, customer: 'client_qa01', totalPrice: total },
    { status: r.status, data: d }, r.status === 200 &&
      d?.totalElements === 1 && rows.length === 1 &&
      sale?.plantId === s.values.snake.id && sale?.quantity === quantity &&
      sale?.customer === 'client_qa01' && Number(sale?.totalPrice) === total);
  });
}
Then('M01-API-013 assertion 1.1 checks HTTP 400 envelope', function (this: M01World) {
  const r = state(this).values.response, b = r.body;
  const actual = { status: r.status, success: b?.success, message: b?.message,
    dataPresent: Object.prototype.hasOwnProperty.call(b ?? {}, 'data') };
  check(this, '1.1', { status: 400, success: false, messageType: 'string', dataPresent: false },
    actual, r.status === 400 && b?.success === false &&
    typeof b?.message === 'string' && actual.dataPresent === false);
});
Then('M01-API-013 assertion 1.2 checks available-stock error', function (this: M01World) {
  const actual = state(this).values.response.body?.errors?.quantity;
  check(this, '1.2', 'Only 10 items available in stock', actual,
    actual === 'Only 10 items available in stock');
});
Then('M01-API-014 assertion 1.1 checks HTTP 409 envelope', function (this: M01World) {
  const r = state(this).values.response, b = r.body;
  const actual = { status: r.status, success: b?.success,
    dataPresent: Object.prototype.hasOwnProperty.call(b ?? {}, 'data') };
  check(this, '1.1', { status: 409, success: false, dataPresent: false }, actual,
    r.status === 409 && b?.success === false && actual.dataPresent === false);
});
Then('M01-API-014 assertion 1.2 checks out-of-stock message', function (this: M01World) {
  const actual = state(this).values.response.body?.message;
  check(this, '1.2', 'This plant is out of stock', actual,
    actual === 'This plant is out of stock');
});
for (const [id, stock] of [['013',10],['014',0]] as const) {
  Then('M01-API-' + id + ' assertion 2.1 checks unchanged stock ' + stock,
    function (this: M01World) {
      const r = state(this).values.plantAfter;
      check(this, '2.1', { status: 200, quantity: stock },
        { status: r.status, quantity: r.body?.data?.quantity },
        r.status === 200 && r.body?.data?.quantity === stock);
    });
  Then('M01-API-' + id + ' assertion 3.1 checks no Client sale',
    function (this: M01World) {
      const r = state(this).values.salesAfter, d = r.body?.data;
      check(this, '3.1', { status: 200, totalElements: 0, content: [] },
        { status: r.status, data: d }, r.status === 200 &&
        d?.totalElements === 0 && Array.isArray(d.content) && d.content.length === 0);
    });
}
Then('M01-API-015 assertion 2.1 checks one success and one rejection', function (this: M01World) {
  const s = state(this), workers: any[] = s.values.workers ?? [];
  const winner = workers.find(x => x.httpStatus === 201);
  const loser = workers.find(x => x.httpStatus === 400);
  const error = 'Only 2 items available in stock';
  check(this, '2.1', { overlap: true, statuses: [201,400],
    successMessage: 'Purchase completed successfully.', stockError: error },
    { overlap: s.values.overlap, workers },
    s.values.overlap === true && workers.length === 2 &&
    workers.filter(x => x.httpStatus === 201).length === 1 &&
    workers.filter(x => x.httpStatus === 400).length === 1 &&
    winner?.response?.success === true &&
    winner?.response?.message === 'Purchase completed successfully.' &&
    loser?.response?.success === false &&
    (loser?.response?.message === error ||
      Object.values(loser?.response?.errors ?? {}).includes(error)));
});
Then('M01-API-015 assertion 2.2 checks successful purchase details', function (this: M01World) {
  const s = state(this), winner = (s.values.workers as any[]).find(x => x.httpStatus === 201);
  const d = winner?.response?.data;
  check(this, '2.2', { plantId: s.values.snake.id, quantity: 3,
    unitPrice: 500, totalPrice: 1500 }, d,
    d?.plantId === s.values.snake.id && d?.quantity === 3 &&
    Number(d?.unitPrice) === 500 && Number(d?.totalPrice) === 1500);
});
Then('M01-API-015 assertion 3.1 checks stock 2', function (this: M01World) {
  const r = state(this).values.plantAfter;
  check(this, '3.1', { status: 200, quantity: 2 },
    { status: r.status, quantity: r.body?.data?.quantity },
    r.status === 200 && r.body?.data?.quantity === 2);
});
Then('M01-API-015 assertion 4.1 checks one sale for the winning Client', function (this: M01World) {
  const s = state(this), r = s.values.salesAfter, d = r.body?.data;
  const rows: any[] = d?.content ?? [], sale = rows[0];
  const winner = (s.values.workers as any[]).find(x => x.httpStatus === 201);
  check(this, '4.1', { status: 200, totalElements: 1,
    plantId: s.values.snake.id, quantity: 3, customer: winner?.client },
    { status: r.status, data: d }, r.status === 200 &&
    d?.totalElements === 1 && rows.length === 1 &&
    sale?.plantId === s.values.snake.id && sale?.quantity === 3 &&
    sale?.customer === winner?.client);
});
Then('M01-API-016 assertion 1.1 checks HTTP 403 envelope', function (this: M01World) {
  const r = state(this).values.response, b = r.body;
  const actual = { status: r.status, success: b?.success,
    dataPresent: Object.prototype.hasOwnProperty.call(b ?? {}, 'data') };
  check(this, '1.1', { status: 403, success: false, dataPresent: false },
    actual, r.status === 403 && b?.success === false && actual.dataPresent === false);
});
Then('M01-API-016 assertion 1.2 checks permission message', function (this: M01World) {
  const actual = state(this).values.response.body?.message;
  check(this, '1.2', 'You do not have permission to access this resource', actual,
    actual === 'You do not have permission to access this resource');
});
Then('M01-API-016 assertion 2.1 checks unchanged stock 10', function (this: M01World) {
  const r = state(this).values.plantAfter;
  check(this, '2.1', { status: 200, quantity: 10 },
    { status: r.status, quantity: r.body?.data?.quantity },
    r.status === 200 && r.body?.data?.quantity === 10);
});
Then('M01-API-016 assertion 3.1 checks no sale', function (this: M01World) {
  const r = state(this).values.salesAfter, d = r.body?.data;
  check(this, '3.1', { status: 200, totalElements: 0, content: [] },
    { status: r.status, data: d }, r.status === 200 &&
    d?.totalElements === 0 && Array.isArray(d.content) && d.content.length === 0);
});
Then(/^all (M01-API-01[1-6]) assertions are satisfied$/,
  async function (this: M01World, id: string) {
    const checks = state(this).checks;
    await note(this, { caseId: id, assertionResults: checks });
    assert.ok(checks.length > 0, 'No assertions were evaluated');
    assert.ok(checks.every(x => x.passed),
      id + ' failed assertions: ' + checks.filter(x => !x.passed).map(x => x.id).join(', '));
  });
