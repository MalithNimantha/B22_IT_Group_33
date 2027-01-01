import { Given, When, After } from '@cucumber/cucumber';
import { Blocked, type M01World, admin, emptySales, plant,
  adminSale, purchase, sales, state, cleanup, note } from './batch_01_helpers';
import { namedClientForUi, openAdmin, saleRows, shot } from './batch_04_ui_helpers';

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
After({ tags: '@batch04' }, async function (this: M01World) {
  try { await cleanup(this); }
  catch (error) {
    await note(this, { classification: 'Fixture cleanup error', error: String(error) });
    return 'pending';
  }
});
Given('M01-UI-001 has three Admin sales with distinct captured timestamps', function (this: M01World) {
  return prepare(this, async () => {
    const s = state(this); s.values.caseId = 'M01-UI-001';
    await admin(this); await emptySales(this);
    const peace = await plant(this, 'Peace Lily', 400, 10);
    const snake = await plant(this, 'Snake Plant', 500, 10);
    const aloe = await plant(this, 'Aloe Vera', 300, 10);
    const t1 = await adminSale(this, peace.id, 1);
    const t2 = await adminSale(this, snake.id, 1);
    const t3 = await adminSale(this, aloe.id, 1);
    s.values.timestamps = { peace: t1.soldDate, snake: t2.soldDate, aloe: t3.soldDate };
    if (!(new Date(t1.soldDate).getTime() < new Date(t2.soldDate).getTime() &&
      new Date(t2.soldDate).getTime() < new Date(t3.soldDate).getTime()))
      throw new Blocked('The three fixture timestamps are not strictly increasing');
    if ((await sales(this)).totalElements !== 3) throw new Blocked('Expected exactly three fixture sales');
    await note(this, { purpose: 'Captured UI-001 fixture timestamps', timestamps: s.values.timestamps });
  });
});
When('I open the default Admin Sales List', async function (this: M01World) {
  const page = await openAdmin(this, '/admin/sales');
  const s = state(this);
  s.values.uiRows = await saleRows(page);
  s.values.uiBody = await page.locator('body').innerText();
  const summary = page.locator('#list-summary');
  s.values.listSummary = { present: await summary.count() === 1,
    text: (await summary.textContent())?.trim() ?? null, visible: await summary.isVisible() };
  s.values.defaultFilters = {
    search: await page.locator('input[name=search]').inputValue(),
    customerType: await page.locator('select[name=customerType]').inputValue(),
    soldFrom: await page.locator('input[name=soldFrom]').inputValue(),
    soldTo: await page.locator('input[name=soldTo]').inputValue(),
  };
  await note(this, { purpose: 'Rendered default Sales List', rows: s.values.uiRows,
    filters: s.values.defaultFilters, url: page.url() });
  await shot(this, '01_Default_Sales_List');
});
Given('M01-UI-002 has Admin and client_qa03 sales only', { timeout: 20000 }, function (this: M01World) {
  return prepare(this, async () => {
    const s = state(this); s.values.caseId = 'M01-UI-002';
    await admin(this); await emptySales(this);
    await namedClientForUi(this, 'client_qa03');
    const snake = await plant(this, 'Snake Plant', 500, 10);
    const aloe = await plant(this, 'Aloe Vera', 500, 10);
    await adminSale(this, snake.id, 1);
    await purchase(this, aloe.id, 1);
    if ((await sales(this)).totalElements !== 2) throw new Blocked('Expected exactly two sales');
  });
});
When('I select Client in the Sales List customer-type filter without Search', async function (this: M01World) {
  const page = await openAdmin(this, '/admin/sales');
  const s = state(this);
  s.values.initialRows = await saleRows(page);
  await shot(this, '01_All_Sales');
  const response = page.waitForResponse(r => r.url().includes('/api/admin/sales') &&
    r.request().method() === 'GET', { timeout: 5000 }).catch(() => null);
  await page.locator('select[name=customerType]').selectOption('CLIENT');
  await response;
  s.values.uiRows = await saleRows(page);
  await note(this, { purpose: 'Rendered Client filter without Search click',
    initialRows: s.values.initialRows, filteredRows: s.values.uiRows, url: page.url() });
  await shot(this, '02_Client_Filtered_Sales');
});
Given('M01-UI-003 has Snake Plant, Dwarf Snake Plant and Peace Lily sales', { timeout: 20000 }, function (this: M01World) {
  return prepare(this, async () => {
    const s = state(this); s.values.caseId = 'M01-UI-003';
    await admin(this); await emptySales(this);
    await namedClientForUi(this, 'client_qa04');
    const snake = await plant(this, 'Snake Plant', 500, 10);
    const dwarf = await plant(this, 'Dwarf Snake Plant', 500, 10);
    const peace = await plant(this, 'Peace Lily', 500, 10);
    await adminSale(this, snake.id, 1);
    await purchase(this, dwarf.id, 1);
    await adminSale(this, peace.id, 1);
    if ((await sales(this)).totalElements !== 3) throw new Blocked('Expected exactly three sales');
  });
});
When('I enter sNaKe and click Search on the Sales List', async function (this: M01World) {
  const page = await openAdmin(this, '/admin/sales');
  const s = state(this);
  s.values.initialRows = await saleRows(page);
  await shot(this, '01_Initial_Sales_List');
  await page.locator('input[name=search]').fill('sNaKe');
  const response = page.waitForResponse(r => r.url().includes('/api/admin/sales') &&
    r.url().includes('search=sNaKe') && r.request().method() === 'GET',
    { timeout: 5000 }).catch(() => null);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await response;
  s.values.uiRows = await saleRows(page);
  await note(this, { purpose: 'Rendered case-insensitive search results',
    search: 'sNaKe', initialRows: s.values.initialRows, resultRows: s.values.uiRows, url: page.url() });
  await shot(this, '02_Search_Results');
});
Given('M01-UI-004 has no sales', function (this: M01World) {
  return prepare(this, async () => {
    state(this).values.caseId = 'M01-UI-004';
    await admin(this); await emptySales(this);
  });
});
Given('M01-UI-005 has one ZZ Plant Admin sale', function (this: M01World) {
  return prepare(this, async () => {
    const s = state(this); s.values.caseId = 'M01-UI-005';
    await admin(this); await emptySales(this);
    const zz = await plant(this, 'ZZ Plant', 300, 10);
    const sale = await adminSale(this, zz.id, 2);
    s.values.plant = zz; s.values.sale = sale;
    if (Number(sale.totalPrice) !== 600 ||
      (await sales(this)).totalElements !== 1) throw new Blocked('ZZ Plant sale fixture mismatch');
  });
});
When('I click Delete for ZZ Plant without confirming', async function (this: M01World) {
  const page = await openAdmin(this, '/admin/sales');
  await shot(this, '01_Before_Delete');
  const row = page.locator('#sales-table tbody tr').filter({ hasText: 'ZZ Plant' });
  await row.getByRole('button', { name: 'Delete' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ state: 'visible' });
  const s = state(this);
  s.values.dialogText = await dialog.innerText();
  const expected = 'Are you sure you want to delete the sale of 2 × "ZZ Plant" to Admin? The quantity will be returned to stock.';
  const message = dialog.getByText(expected, { exact: true });
  s.values.dialogMessage = await message.isVisible() ? await message.innerText() : null;
  s.values.cancelVisible = await dialog.getByRole('button', { name: 'Cancel', exact: true }).isVisible();
  s.values.deleteVisible = await dialog.getByRole('button', { name: 'Delete', exact: true }).isVisible();
  s.values.rowStillVisible = await row.isVisible();
  const preConfirmSales = await sales(this);
  s.values.saleStillPresentInApi = preConfirmSales.content.some((x: any) => x.id === s.values.sale.id);
  await note(this, { purpose: 'Rendered delete confirmation before any confirmation',
    dialogText: s.values.dialogText, exactMessage: s.values.dialogMessage,
    cancelVisible: s.values.cancelVisible, deleteVisible: s.values.deleteVisible,
    rowStillVisible: s.values.rowStillVisible, saleStillPresentInApi: s.values.saleStillPresentInApi });
  await shot(this, '02_Delete_Confirmation');
});
Given('M01-UI-006 has one Peace Lily Admin sale', function (this: M01World) {
  return prepare(this, async () => {
    const s = state(this); s.values.caseId = 'M01-UI-006';
    await admin(this); await emptySales(this);
    const peace = await plant(this, 'Peace Lily', 400, 10);
    const sale = await adminSale(this, peace.id, 2);
    s.values.plant = peace; s.values.sale = sale;
    if (Number(sale.totalPrice) !== 800 ||
      (await sales(this)).totalElements !== 1) throw new Blocked('Peace Lily sale fixture mismatch');
  });
});
When('I confirm deletion of Peace Lily through the UI', { timeout: 15000 }, async function (this: M01World) {
  const page = await openAdmin(this, '/admin/sales');
  await shot(this, '01_Before_Delete');
  const row = page.locator('#sales-table tbody tr').filter({ hasText: 'Peace Lily' });
  await row.getByRole('button', { name: 'Delete' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ state: 'visible' });
  const s = state(this);
  s.values.dialogText = await dialog.innerText();
  await shot(this, '02_Delete_Confirmation');
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  const toast = page.getByText('Sale deleted successfully', { exact: true });
  s.values.notificationVisible =
    await toast.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
  s.values.notificationText = s.values.notificationVisible ? await toast.innerText() : null;
  s.values.uiRows = await saleRows(page);
  await note(this, { purpose: 'Rendered result after UI-confirmed deletion',
    notificationVisible: s.values.notificationVisible,
    notificationText: s.values.notificationText, rows: s.values.uiRows });
  await shot(this, '03_Deletion_Result');
});
Given('M01-UI-007 has Snake Plant with stock 10', function (this: M01World) {
  return prepare(this, async () => {
    state(this).values.caseId = 'M01-UI-007';
    await admin(this);
    state(this).values.plant = await plant(this, 'Snake Plant', 500, 10);
  });
});
When('I open the Sell Plant page and its Plant dropdown', async function (this: M01World) {
  const page = await openAdmin(this, '/admin/sales/new');
  const select = page.locator('select[name=plantId]');
  const s = state(this);
  s.values.initialPlaceholder = await select.locator('option:checked').innerText();
  await shot(this, '01_Initial_Sell_Plant');
  await select.click();
  s.values.options = (await select.locator('option').allTextContents()).map(x => x.trim());
  await note(this, { purpose: 'Rendered Plant dropdown options',
    initialPlaceholder: s.values.initialPlaceholder, options: s.values.options });
  await select.selectOption(String(s.values.plant.id));
  await shot(this, '02_Selected_Plant_Option');
});
Given('M01-UI-008 has Aloe Vera with stock 8', function (this: M01World) {
  return prepare(this, async () => {
    state(this).values.caseId = 'M01-UI-008';
    await admin(this);
    state(this).values.plant = await plant(this, 'Aloe Vera', 300, 8);
  });
});
When('I select Aloe Vera and click Sell with empty Quantity', async function (this: M01World) {
  const page = await openAdmin(this, '/admin/sales/new');
  const select = page.locator('select[name=plantId]');
  const quantity = page.locator('input[name=quantity]');
  const s = state(this);
  s.values.quantityInitially = await quantity.inputValue();
  await select.click();
  await select.selectOption(String(s.values.plant.id));
  await shot(this, '01_Empty_Quantity_Before_Submission');
  await page.getByRole('button', { name: 'Sell', exact: true }).click();
  const error = page.getByText('Quantity is required', { exact: true });
  s.values.errorVisible =
    await error.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
  s.values.errorText = s.values.errorVisible ? await error.innerText() : null;
  s.values.errorColor = s.values.errorVisible ?
    await error.evaluate(el => getComputedStyle(el).color) : null;
  s.values.errorBox = s.values.errorVisible ? await error.boundingBox() : null;
  s.values.quantityBox = await quantity.boundingBox();
  s.values.url = page.url();
  await note(this, { purpose: 'Rendered empty Quantity validation',
    initially: s.values.quantityInitially, errorText: s.values.errorText,
    color: s.values.errorColor, errorBox: s.values.errorBox,
    quantityBox: s.values.quantityBox, url: s.values.url });
  await shot(this, '02_Quantity_Validation_Result');
});

