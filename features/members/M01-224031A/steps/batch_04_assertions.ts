import { Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { type M01World, state, note } from './batch_01_helpers';
import { sriLankaMinute, uiCheck } from './batch_04_ui_helpers';

Then('M01-UI-001 assertion 1.1 checks the rendered plant order', function (this: M01World) {
  const s = state(this), actual = s.values.uiRows.map((x: any) => x.plant);
  const f = s.values.defaultFilters;
  uiCheck(this, '1.1', ['Aloe Vera','Snake Plant','Peace Lily'],
    { plants: actual, filters: f },
    actual.length === 3 && actual[0] === 'Aloe Vera' &&
    actual[1] === 'Snake Plant' && actual[2] === 'Peace Lily' &&
    f.search === '' && f.customerType === 'ALL' && f.soldFrom === '' && f.soldTo === '');
});
Then('M01-UI-001 assertion 1.2 checks rendered Sri Lanka sold dates', function (this: M01World) {
  const s = state(this), t = s.values.timestamps;
  const expected = [sriLankaMinute(t.aloe), sriLankaMinute(t.snake), sriLankaMinute(t.peace)];
  const actual = s.values.uiRows.map((x: any) => x.soldDate);
  uiCheck(this, '1.2', expected, actual, actual.length === 3 &&
    actual.every((x: string, i: number) => x === expected[i] &&
      /^[0-9]{2} [A-Z][a-z]{2} [0-9]{4}, ([01][0-9]|2[0-3]):[0-5][0-9]$/.test(x)));
});
Then('M01-UI-002 assertion 1.1 checks only client_qa03 Aloe Vera', function (this: M01World) {
  const s = state(this), rows = s.values.uiRows;
  uiCheck(this, '1.1', [{ plant: 'Aloe Vera', customer: 'client_qa03' }], rows,
    rows.length === 1 && rows[0].plant === 'Aloe Vera' &&
    rows[0].customer === 'client_qa03' && s.values.initialRows.length === 2);
});
Then('M01-UI-002 assertion 1.2 checks Admin Snake Plant is absent', function (this: M01World) {
  const rows = state(this).values.uiRows;
  uiCheck(this, '1.2', 'No Snake Plant Admin sale', rows,
    !rows.some((x: any) => x.plant === 'Snake Plant' && x.customer === 'Admin'));
});
Then('M01-UI-003 assertion 2.1 checks the two matching sales', function (this: M01World) {
  const s = state(this), names = s.values.uiRows.map((x: any) => x.plant);
  uiCheck(this, '2.1', ['Snake Plant','Dwarf Snake Plant'], names,
    names.length === 2 && names.includes('Snake Plant') &&
    names.includes('Dwarf Snake Plant') && s.values.initialRows.length === 3);
});
Then('M01-UI-003 assertion 2.2 checks Peace Lily is absent', function (this: M01World) {
  const names = state(this).values.uiRows.map((x: any) => x.plant);
  uiCheck(this, '2.2', 'Peace Lily absent', names, !names.includes('Peace Lily'));
});
Then('M01-UI-004 assertion 1.1 checks No sales found', function (this: M01World) {
  const body = state(this).values.uiBody;
  uiCheck(this, '1.1', 'No sales found', body, body.includes('No sales found'));
});
Then('M01-UI-004 assertion 1.2 checks no sale rows', function (this: M01World) {
  const rows = state(this).values.uiRows;
  uiCheck(this, '1.2', 0, rows, rows.length === 0);
});
Then('M01-UI-004 assertion 1.3 checks no results summary', function (this: M01World) {
  const actual = state(this).values.listSummary;
  uiCheck(this, '1.3', 'Empty #list-summary element', actual,
    actual.present === true && actual.text === '');
});
Then('M01-UI-005 assertion 1.1 checks the exact confirmation text', function (this: M01World) {
  const actual = state(this).values.dialogMessage;
  const expected = 'Are you sure you want to delete the sale of 2 × "ZZ Plant" to Admin? The quantity will be returned to stock.';
  uiCheck(this, '1.1', expected, actual, actual === expected);
});
Then('M01-UI-005 assertion 1.2 checks Cancel and Delete controls', function (this: M01World) {
  const s = state(this).values;
  const actual = { cancelVisible: s.cancelVisible, deleteVisible: s.deleteVisible };
  uiCheck(this, '1.2', { cancelVisible: true, deleteVisible: true }, actual,
    actual.cancelVisible === true && actual.deleteVisible === true);
});
Then('M01-UI-005 assertion 1.3 checks the sale remains visible', function (this: M01World) {
  const s = state(this).values;
  const actual = { renderedRowVisible: s.rowStillVisible, saleStillPresentInApi: s.saleStillPresentInApi };
  uiCheck(this, '1.3', { renderedRowVisible: true, saleStillPresentInApi: true }, actual,
    actual.renderedRowVisible === true && actual.saleStillPresentInApi === true);
});
Then('M01-UI-006 assertion 1.1 checks confirmation appeared', function (this: M01World) {
  const actual = state(this).values.dialogText;
  uiCheck(this, '1.1', 'Delete sale confirmation prompt', actual,
    typeof actual === 'string' && actual.includes('Delete sale'));
});
Then('M01-UI-006 assertion 2.1 checks Peace Lily is absent', function (this: M01World) {
  const rows = state(this).values.uiRows;
  uiCheck(this, '2.1', 'Peace Lily sale absent', rows,
    !rows.some((x: any) => x.plant === 'Peace Lily'));
});
Then('M01-UI-006 assertion 2.2 checks the success notification', function (this: M01World) {
  const s = state(this);
  uiCheck(this, '2.2', 'Sale deleted successfully',
    { visible: s.values.notificationVisible, text: s.values.notificationText },
    s.values.notificationVisible === true && s.values.notificationText === 'Sale deleted successfully');
});
Then('M01-UI-007 assertion 1.1 checks the initial placeholder', function (this: M01World) {
  const actual = state(this).values.initialPlaceholder;
  uiCheck(this, '1.1', 'Select a plant', actual, actual === 'Select a plant');
});
Then('M01-UI-007 assertion 2.1 checks the exact Snake Plant option', function (this: M01World) {
  const options = state(this).values.options;
  uiCheck(this, '2.1', 'Snake Plant (Stock: 10)', options,
    options.includes('Snake Plant (Stock: 10)'));
});
Then('M01-UI-008 assertion 1.1 checks Quantity was initially empty', function (this: M01World) {
  const actual = state(this).values.quantityInitially;
  uiCheck(this, '1.1', '', actual, actual === '');
});
Then('M01-UI-008 assertion 4.1 checks red required message below Quantity', function (this: M01World) {
  const s = state(this), color = s.values.errorColor as string | null;
  const match = color?.match(/rgba?[(]([0-9]+),[ ]*([0-9]+),[ ]*([0-9]+)/);
  const red = !!match && Number(match[1]) > Number(match[2]) * 1.4 &&
    Number(match[1]) > Number(match[3]) * 1.4;
  const below = s.values.errorBox && s.values.quantityBox &&
    s.values.errorBox.y >= s.values.quantityBox.y + s.values.quantityBox.height;
  const actual = { text: s.values.errorText, color, below };
  uiCheck(this, '4.1', { text: 'Quantity is required', color: 'red', below: true },
    actual, s.values.errorVisible === true && s.values.errorText === 'Quantity is required' &&
    red && below === true);
});
Then('M01-UI-008 assertion 4.2 checks the Sell Plant URL remains', function (this: M01World) {
  const actual = new URL(state(this).values.url).pathname;
  uiCheck(this, '4.2', '/admin/sales/new', actual, actual === '/admin/sales/new');
});
Then(/^all (M01-UI-00[1-8]) assertions are satisfied$/, async function (this: M01World, id: string) {
  const checks = state(this).checks;
  await note(this, { caseId: id, assertionResults: checks });
  assert.ok(checks.length > 0, 'No UI assertions evaluated');
  assert.ok(checks.every(x => x.passed),
    id + ' failed UI assertions: ' + checks.filter(x => !x.passed).map(x => x.id).join(', '));
});
