import { Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { type M01World, state, note } from './batch_01_helpers';

function check(w: M01World, id: string, expected: unknown, actual: unknown, passed: boolean): void {
  state(w).checks.push({ id, expected, actual, passed });
}
function envelope(w: M01World, id: string): void {
  const r = state(w).values.response;
  const actual = { status: r.status, success: r.body?.success, message: r.body?.message };
  const expected = { status: 200, success: true, message: 'Sales retrieved successfully' };
  check(w, id, expected, actual, actual.status === expected.status &&
    actual.success === expected.success && actual.message === expected.message);
}
Then('M01-API-001 assertion 1.1 checks the response envelope', function (this: M01World) {
  envelope(this, '1.1');
});
Then('M01-API-001 assertion 1.2 checks both exact transactions', function (this: M01World) {
  const rows: any[] = state(this).values.response.body?.data?.content ?? [];
  const expected = [
    { plantName: 'Snake Plant', quantity: 2, unitPrice: 500, totalPrice: 1000, customer: 'Admin', customerType: 'ADMIN' },
    { plantName: 'Aloe Vera', quantity: 3, unitPrice: 300, totalPrice: 900, customer: 'client_qa01', customerType: 'CLIENT' },
  ];
  const matched = expected.every(e => rows.some(r =>
    r.plantName === e.plantName && r.quantity === e.quantity &&
    Number(r.unitPrice) === e.unitPrice && Number(r.totalPrice) === e.totalPrice &&
    r.customer === e.customer && r.customerType === e.customerType));
  check(this, '1.2', expected, rows, rows.length === 2 && matched);
});
Then('M01-API-001 assertion 1.3 checks default pagination', function (this: M01World) {
  const d = state(this).values.response.body?.data;
  const actual = { totalElements: d?.totalElements, page: d?.page, size: d?.size };
  const expected = { totalElements: 2, page: 1, size: 10 };
  check(this, '1.3', expected, actual, actual.totalElements === 2 && actual.page === 1 && actual.size === 10);
});
Then('M01-API-001 assertion 1.4 checks newest-first order', function (this: M01World) {
  const rows: any[] = state(this).values.response.body?.data?.content ?? [];
  const actual = rows.map(x => ({ plantName: x.plantName, soldDate: x.soldDate }));
  const passed = rows.length === 2 && rows[0].plantName === 'Aloe Vera' &&
    rows[1].plantName === 'Snake Plant' &&
    new Date(rows[0].soldDate).getTime() > new Date(rows[1].soldDate).getTime();
  check(this, '1.4', ['Aloe Vera', 'Snake Plant'], actual, passed);
});
Then('M01-API-002 assertion 1.1 checks the response envelope', function (this: M01World) {
  envelope(this, '1.1');
});
Then('M01-API-002 assertion 1.2 checks historical price and total', function (this: M01World) {
  const rows: any[] = state(this).values.response.body?.data?.content ?? [];
  const matches = rows.filter(x => x.plantName === 'Jade Plant');
  const sale = matches[0], original = state(this).values.jadeSale;
  const actual = { matchingSales: matches.length, sale, originalSaleId: original?.id };
  const expected = { matchingSales: 1, unitPrice: 400, quantity: 2, totalPrice: 800,
    customer: 'Admin', currentPlantPrice: 650 };
  check(this, '1.2', expected, actual, matches.length === 1 &&
    sale?.id === original?.id && Number(sale?.unitPrice) === 400 &&
    sale?.quantity === 2 && Number(sale?.totalPrice) === 800 && sale?.customer === 'Admin');
});
Then('M01-API-003 assertion 1.1 checks the validation envelope', function (this: M01World) {
  const r = state(this).values.response;
  const actual = { status: r.status, success: r.body?.success,
    dataPresent: Object.prototype.hasOwnProperty.call(r.body ?? {}, 'data') };
  const expected = { status: 400, success: false, dataPresent: false };
  check(this, '1.1', expected, actual, actual.status === 400 &&
    actual.success === false && actual.dataPresent === false);
});
Then('M01-API-003 assertion 1.2 checks the exact date error', function (this: M01World) {
  const body = state(this).values.response.body;
  const expected = 'soldFrom must be on or before soldTo';
  check(this, '1.2', expected, body, body?.message === expected);
});
Then('M01-API-004 assertion 1.1 checks the deletion response', function (this: M01World) {
  const r = state(this).values.deleted;
  const expected = { status: 200, success: true, message: 'Sale deleted successfully', dataPresent: false };
  const actual = { status: r.status, success: r.body?.success, message: r.body?.message,
    dataPresent: Object.prototype.hasOwnProperty.call(r.body ?? {}, 'data') };
  check(this, '1.1', expected, actual, actual.status === 200 && actual.success === true &&
    actual.message === expected.message && actual.dataPresent === false);
});
Then('M01-API-004 assertion 2.1 checks restored stock', function (this: M01World) {
  const r = state(this).values.plantAfter;
  const actual = { status: r.status, quantity: r.body?.data?.quantity };
  check(this, '2.1', { status: 200, quantity: 10 }, actual,
    actual.status === 200 && actual.quantity === 10);
});
Then('M01-API-004 assertion 3.1 checks empty Admin sales', function (this: M01World) {
  const r = state(this).values.salesAfter, d = r.body?.data;
  const actual = { status: r.status, totalElements: d?.totalElements, content: d?.content };
  check(this, '3.1', { status: 200, totalElements: 0, content: [] }, actual,
    r.status === 200 && d?.totalElements === 0 && Array.isArray(d.content) && d.content.length === 0);
});
Then('M01-API-004 assertion 4.1 checks empty Client purchases', function (this: M01World) {
  const r = state(this).values.historyAfter, d = r.body?.data;
  const actual = { status: r.status, totalElements: d?.totalElements, content: d?.content };
  check(this, '4.1', { status: 200, totalElements: 0, content: [] }, actual,
    r.status === 200 && d?.totalElements === 0 && Array.isArray(d.content) && d.content.length === 0);
});
Then(/^all (M01-API-00[1-4]) assertions are satisfied$/, async function (this: M01World, id: string) {
  const checks = state(this).checks;
  await note(this, { caseId: id, assertionResults: checks });
  assert.ok(checks.length > 0, 'No assertions were evaluated');
  assert.ok(checks.every(x => x.passed),
    id + ' failed assertions: ' + checks.filter(x => !x.passed).map(x => x.id).join(', '));
});
