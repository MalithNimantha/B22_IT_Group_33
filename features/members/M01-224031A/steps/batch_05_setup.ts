import { Given, When, After } from '@cucumber/cucumber';
import type { BrowserContext, Page } from 'playwright';
import { Blocked, type M01World, admin, client, seededClient, emptySales, plant,
  sales, state, cleanup, note, api, ok } from './batch_01_helpers';
import { openAdmin, shot } from './batch_04_ui_helpers';
import { openClient, pagePath } from './batch_05_ui_helpers';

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
async function setupPlant(w: M01World, id: string, name: string, price: number, stock: number, clientNeeded: boolean): Promise<void> {
  state(w).values.caseId = id;
  await admin(w);
  if (clientNeeded) await seededClient(w, id);
  await emptySales(w);
  state(w).values.plant = await plant(w, name, price, stock);
  await note(w, { purpose: 'Verified scenario-owned plant fixture', caseId: id,
    plantId: state(w).values.plant.id, name, price, stock });
}
After({ tags: '@batch05' }, async function (this: M01World) {
  try { await cleanup(this); }
  catch (error) {
    await note(this, { classification: 'Fixture cleanup error', error: String(error) });
    return 'pending';
  }
});
Given('M01-UI-009 has Peace Lily at price 400 and stock 8', function (this: M01World) {
  return prepare(this, () => setupPlant(this, 'M01-UI-009', 'Peace Lily', 400, 8, false));
});
When('I sell three Peace Lily plants through the Admin UI', { timeout: 15000 }, async function (this: M01World) {
  const p = await openAdmin(this, '/admin/sales/new'), s = state(this);
  const select = p.locator('select[name=plantId]');
  s.values.option = await select.locator('option[value="' + s.values.plant.id + '"]').innerText();
  await select.selectOption(String(s.values.plant.id));
  await p.locator('input[name=quantity]').fill('3');
  await shot(this, '01_Sell_Plant_Before_Submission');
  await p.getByRole('button', { name: 'Sell', exact: true }).click();
  await p.waitForURL(url => url.pathname === '/admin/sales');
  s.values.url = pagePath(p);
  const toast = p.getByText('Sale completed successfully', { exact: true });
  s.values.toastVisible = await toast.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
  s.values.toastText = s.values.toastVisible ? await toast.innerText() : null;
  await shot(this, '02_Sale_Success');
  const list = await sales(this);
  const match = list.content.find((x: any) => x.plantId === s.values.plant.id && x.quantity === 3 && x.customer === 'Admin');
  if (match) s.saleIds.push(match.id);
  await note(this, { purpose: 'UI Admin sale result', url: s.values.url,
    notification: s.values.toastText, saleId: match?.id ?? null });
});
Given('M01-UI-010 has an authenticated Admin and no sale submission', function (this: M01World) {
  return prepare(this, async () => { state(this).values.caseId = 'M01-UI-010'; await admin(this); await emptySales(this); });
});
When('I click Cancel on the Sell Plant page', async function (this: M01World) {
  const p = await openAdmin(this, '/admin/sales/new');
  await shot(this, '01_Sell_Plant_Before_Cancel');
  await p.getByText('Cancel', { exact: true }).click();
  await p.waitForURL(url => url.pathname === '/admin/sales');
  state(this).values.url = pagePath(p);
  await shot(this, '02_Sales_List_After_Cancel');
});
for (const [id, stock] of [['M01-UI-011',10],['M01-UI-012',10],['M01-UI-013',0],['M01-UI-015',10]] as const) {
  Given(id + ' has an active Client and Snake Plant stock ' + (stock === 0 ? 'zero' : '10'),
    function (this: M01World) { return prepare(this, () => setupPlant(this, id, 'Snake Plant', 500, stock, true)); });
}
When('I open the Client Buy Plant page without changing Quantity', async function (this: M01World) {
  const s = state(this), p = await openClient(this, '/client/plants/' + s.values.plant.id + '/buy');
  s.values.quantity = await p.locator('input[name=quantity]').inputValue();
  await note(this, { purpose: 'Rendered default Buy Plant quantity', quantity: s.values.quantity, url: p.url() });
  await shot(this, '01_Default_Buy_Quantity');
});
When('I change Buy Plant Quantity from one to three without purchasing', async function (this: M01World) {
  const s = state(this), p = await openClient(this, '/client/plants/' + s.values.plant.id + '/buy');
  s.values.initialQuantity = await p.locator('input[name=quantity]').inputValue();
  await shot(this, '01_Buy_Plant_Initial');
  await p.locator('input[name=quantity]').fill('3');
  s.values.buyBody = await p.locator('body').innerText();
  await note(this, { purpose: 'Rendered recalculated total', initialQuantity: s.values.initialQuantity,
    currentQuantity: await p.locator('input[name=quantity]').inputValue(), body: s.values.buyBody });
  await shot(this, '02_Updated_Total');
});
When('I open the out-of-stock Buy Plant page', async function (this: M01World) {
  const s = state(this), p = await openClient(this, '/client/plants/' + s.values.plant.id + '/buy');
  const banner = p.getByText('This plant is out of stock', { exact: true });
  s.values.bannerVisible = await banner.isVisible();
  s.values.bannerText = s.values.bannerVisible ? await banner.innerText() : null;
  s.values.bannerColor = s.values.bannerVisible ? await banner.evaluate(e => getComputedStyle(e).backgroundColor) : null;
  s.values.bannerParentColor = s.values.bannerVisible ? await banner.evaluate(e => getComputedStyle(e.parentElement!).backgroundColor) : null;
  s.values.bannerInsideCard = s.values.bannerVisible ? await banner.evaluate(e => !!e.closest('.card')) : false;
  s.values.purchaseDisabled = await p.getByRole('button', { name: 'Confirm Purchase' }).isDisabled();
  await note(this, { purpose: 'Rendered out-of-stock state', bannerText: s.values.bannerText,
    bannerColor: s.values.bannerColor, bannerParentColor: s.values.bannerParentColor,
    bannerInsideCard: s.values.bannerInsideCard, purchaseDisabled: s.values.purchaseDisabled });
  await shot(this, '01_Out_Of_Stock');
});
Given('M01-UI-014 has an active Client and no plant ID 999999', function (this: M01World) {
  return prepare(this, async () => {
    state(this).values.caseId = 'M01-UI-014'; await admin(this); await seededClient(this, 'M01-UI-014');
    const r = await api(this, 'GET', '/api/admin/plants/999999', state(this).admin);
    if (r.status !== 404) throw new Blocked('Plant ID 999999 is not verified absent: HTTP ' + r.status);
  });
});
When('I open the unknown Buy Plant ID directly', async function (this: M01World) {
  const p = await openClient(this, '/client/plants/999999/buy');
  const s = state(this);
  s.values.notFoundVisible = await p.getByText('Plant not found', { exact: true }).first().isVisible();
  const back = p.getByRole('link', { name: 'Back to Catalog', exact: true });
  s.values.backVisible = await back.isVisible();
  s.values.backEnabled = s.values.backVisible && await back.isEnabled();
  s.values.backHref = s.values.backVisible ? await back.getAttribute('href') : null;
  s.values.backClass = s.values.backVisible ? await back.getAttribute('class') : null;
  await note(this, { purpose: 'Rendered unknown-plant state', notFoundVisible: s.values.notFoundVisible,
    backVisible: s.values.backVisible, backEnabled: s.values.backEnabled,
    backHref: s.values.backHref, backClass: s.values.backClass, url: p.url() });
  await shot(this, '01_Plant_Not_Found');
});
When('I purchase three Snake Plant units through the Client UI', { timeout: 20000 }, async function (this: M01World) {
  const s = state(this), p = await openClient(this, '/client/plants/' + s.values.plant.id + '/buy');
  s.values.stockBefore = ok(await api(this, 'GET', '/api/admin/plants/' + s.values.plant.id, s.admin), 200, 'Read stock before purchase').quantity;
  await p.locator('input[name=quantity]').fill('3');
  await shot(this, '01_Buy_Plant_Before_Submission');
  await p.getByRole('button', { name: 'Confirm Purchase' }).click();
  await p.waitForURL(url => url.pathname === '/client/purchases');
  s.values.url = pagePath(p);
  const toast = p.getByText('Purchase completed successfully.', { exact: true });
  s.values.toastVisible = await toast.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
  s.values.toastText = s.values.toastVisible ? await toast.innerText() : null;
  await shot(this, '02_Purchase_Success');
  const list = await sales(this);
  const match = list.content.find((x: any) => x.plantId === s.values.plant.id && x.quantity === 3 && x.customer === 'user');
  if (match) s.saleIds.push(match.id);
  s.values.stockAfter = ok(await api(this, 'GET', '/api/admin/plants/' + s.values.plant.id, s.admin), 200, 'Read stock after purchase').quantity;
  await note(this, { purpose: 'Supplementary BUG-M01-01 stock observation', stockBefore: s.values.stockBefore,
    purchasedQuantity: 3, expectedRemainingStock: 7, actualRemainingStock: s.values.stockAfter,
    saleId: match?.id ?? null, workbookUiAssertionsEvaluatedSeparately: true });
});
Given('M01-UI-016 has distinct active Clients client_qa01 and client_qa02 and Snake Plant stock 5', { timeout: 20000 }, function (this: M01World) {
  return prepare(this, async () => {
    const s = state(this); s.values.caseId = 'M01-UI-016';
    await admin(this); await emptySales(this);
    const failures: string[] = [];
    for (const username of ['client_qa01','client_qa02'] as const) {
      try { await client(this, username); }
      catch (e) { if (e instanceof Blocked) failures.push(e.message); else throw e; }
    }
    if (failures.length) throw new Blocked('Two distinct authenticated Clients required; ' + failures.join(' | '));
    s.values.plant = await plant(this, 'Snake Plant', 500, 5);
  });
});
async function namedPage(context: BrowserContext, username: string, password: string, path: string): Promise<Page> {
  const p = await context.newPage();
  await p.goto('/client/login', { waitUntil: 'domcontentloaded' });
  await p.locator('input[name=username]').fill(username);
  await p.locator('input[name=password]').fill(password);
  await Promise.all([p.waitForURL(u => u.pathname !== '/client/login'),
    p.getByRole('button', { name: 'Login', exact: true }).click()]);
  await p.goto(path, { waitUntil: 'domcontentloaded' });
  await p.waitForLoadState('networkidle');
  return p;
}
When('Client A holds quantity four while Client B buys three', { timeout: 30000 }, async function (this: M01World) {
  const s = state(this), password = process.env.M01_CLIENT_FIXTURE_PASSWORD!;
  const aContext = await this.browser?.newContext({ baseURL: process.env.BASE_URL });
  if (!aContext) { await this.usePage(); }
  const browser = this.browser!;
  const aCtx = aContext ?? await browser.newContext({ baseURL: process.env.BASE_URL });
  const bCtx = await browser.newContext({ baseURL: process.env.BASE_URL });
  try {
    const path = '/client/plants/' + s.values.plant.id + '/buy';
    const a = await namedPage(aCtx, 'client_qa01', password, path);
    await a.locator('input[name=quantity]').fill('4');
    const b = await namedPage(bCtx, 'client_qa02', password, path);
    await b.locator('input[name=quantity]').fill('3');
    await b.getByRole('button', { name: 'Confirm Purchase' }).click();
    const bNavigated = await b.waitForURL(u => u.pathname === '/client/purchases', { timeout: 5000 })
      .then(() => true).catch(() => false);
    s.values.bRedirect = pagePath(b);
    const bToast = b.getByText('Purchase completed successfully.', { exact: true });
    s.values.bToast = bNavigated && await bToast.waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true).catch(() => false);
    const list = await sales(this);
    const match = list.content.find((x: any) => x.plantId === s.values.plant.id && x.quantity === 3 && x.customer === 'client_qa02');
    if (match) s.saleIds.push(match.id);
    if (!s.values.bToast) throw new Blocked('UI-016 setup checkpoint: Client B success redirect or notification unavailable');
    await b.goto(path, { waitUntil: 'domcontentloaded' });
    const bStock = b.getByText('Available Stock', { exact: true }).locator('..').getByText('2', { exact: true });
    s.values.bRenderedStockTwo = await bStock.waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true).catch(() => false);
    s.values.bBody = await b.locator('body').innerText();
    const stock = ok(await api(this, 'GET', '/api/admin/plants/' + s.values.plant.id, s.admin), 200, 'Read stock checkpoint').quantity;
    s.values.stockCheckpoint = stock;
    await note(this, { purpose: 'UI-016 setup checkpoint', bRedirect: s.values.bRedirect,
      bToast: s.values.bToast, stock, bRenderedStockTwo: s.values.bRenderedStockTwo,
      bRenderedBody: s.values.bBody });
    const originalForB = this.page; this.page = b;
    try { await shot(this, '01_Client_B_Stock_Checkpoint'); } finally { this.page = originalForB; }
    if (stock !== 2 || !s.values.bRenderedStockTwo)
      throw new Blocked('UI-016 setup checkpoint failed: Client B purchase must leave rendered and server stock 2');
    await a.getByRole('button', { name: 'Confirm Purchase' }).click();
    const aAlert = a.getByText('Only 2 items available in stock', { exact: true });
    s.values.aAlertVisible = await aAlert.waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true).catch(() => false);
    const aStock = a.getByText('Available Stock', { exact: true }).locator('..').getByText('2', { exact: true });
    s.values.aRenderedStockTwo = await aStock.waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true).catch(() => false);
    s.values.aPath = pagePath(a);
    s.values.aBody = await a.locator('body').innerText();
    s.values.aStock = ok(await api(this, 'GET', '/api/admin/plants/' + s.values.plant.id, s.admin), 200, 'Read refreshed stock').quantity;
    const after = await sales(this);
    for (const row of after.content as any[]) if (row.plantId === s.values.plant.id && row.customer === 'client_qa01' && !s.saleIds.includes(row.id)) s.saleIds.push(row.id);
    const originalPage = this.page; this.page = a;
    try { await shot(this, '01_Stale_Stock_Result'); } finally { this.page = originalPage; }
  } catch (error) {
    if (error instanceof Blocked) {
      await note(this, { classification: 'Blocked', precondition: error.message });
      return 'pending';
    }
    throw error;
  } finally { await aCtx.close(); await bCtx.close(); }
});
