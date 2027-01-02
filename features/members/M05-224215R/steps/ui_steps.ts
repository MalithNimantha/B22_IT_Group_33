// UI steps. Locators and page actions are in ../pages (Page Object Model); the checks are here.
import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { pagesFor } from '../pages';
import type { CardLink, Card } from '../pages/DashboardPage';
import type { HeaderItem } from '../pages/ClientHeader';
import { adminCall, adminSale, call, category, credentials, listAll, page, plant, type M05World, type Role } from './world';
import { eventually } from './wait';

const COLOURS: Record<string, string> = {
  green: 'rgb(25, 135, 84)', red: 'rgb(220, 53, 69)', orange: 'rgb(253, 126, 20)',
};
const on = (w: M05World) => pagesFor(page(w));
const showsText = (w: M05World, text: string, message = '') =>
  eventually(() => on(w).login.hasText(text), true, message || 'Missing text: ' + text);
const address = (w: M05World, expected: string, message = '') =>
  eventually(async () => on(w).login.address(), expected, message);
const headerShows = (w: M05World, item: HeaderItem) =>
  eventually(() => on(w).header.isVisible(item), true, item + ' is not visible');
const headerHides = (w: M05World, item: HeaderItem) =>
  eventually(() => on(w).header.count(item), 0, item + ' should not be shown');

async function open(w: M05World, target: string): Promise<void> {
  const tab: Page = await w.usePage();
  w.pageStatus = await pagesFor(tab).login.goto(target);
}
async function fillLogin(w: M05World, role: Role): Promise<void> {
  const { username, password } = credentials(role);
  const { login } = on(w);
  await login.enter(username, password);
  assert.equal(await login.passwordType(), 'password', 'Password is not masked');
  await login.submit();
}

// ---------- Opening pages and logging in
Given('I open {string}', function (this: M05World, target: string) { return open(this, target); });
When('I log in with the default {string} account', function (this: M05World, role: Role) {
  return fillLogin(this, role);
});
Given('I am logged in to the Admin App', async function (this: M05World) {
  await open(this, '/admin/login');
  await fillLogin(this, 'admin');
  await page(this).waitForURL('**/admin/dashboard');
});
Given('I am logged in to the Client App', async function (this: M05World) {
  await open(this, '/client/login');
  await fillLogin(this, 'client');
  await page(this).waitForURL('**/client/plants');
});
Then('the page address is {string}', async function (this: M05World, expected: string) {
  await address(this, expected);
});

// ---------- Test data
Given('main and sub-categories exist', async function (this: M05World) {
  const indoor = await category(this, 'Indoor');
  const outdoor = await category(this, 'Outdoor');
  await category(this, 'Ferns', indoor);
  await category(this, 'Succulents', indoor);
  await category(this, 'Roses', outdoor);
});
Given('plants with quantity 0, 4, 5 and 10 exist', async function (this: M05World) {
  for (const [name, quantity] of [['Zero', 0], ['Four', 4], ['Five', 5], ['Alpha', 10]] as const) {
    await plant(this, 'M01 Fern ' + name, 10, quantity);
  }
});
Given('an active and an inactive Client user exist', async function (this: M05World) {
  for (const [username, active] of [['m05active', true], ['m05inactive', false]] as const) {
    let user = (await listAll(this, '/api/admin/users')).find(u => u.username === username);
    if (!user) {
      const { password } = credentials('client');
      const result = await call(this, 'POST', '/api/client/public/auth/register', undefined,
        { fullName: 'Test Person', email: username + '@example.test', username, password, confirmPassword: password });
      assert.equal(result.status, 201, result.text);
      user = (await listAll(this, '/api/admin/users')).find(u => u.username === username);
    }
    if (user.status !== (active ? 'ACTIVE' : 'INACTIVE')) {
      await adminCall(this, 'PATCH', `/api/admin/users/${user.id}/${active ? 'activate' : 'deactivate'}`);
    }
  }
});
Given('a sale of {int} plants priced {float} exists', async function (this: M05World, quantity: number, price: number) {
  await adminSale(this, (await plant(this, 'M05 Costly Plant', price, 10)).id, quantity);
});
Given('more than 12 {string} plants exist', async function (this: M05World, word: string) {
  for (let n = 1; n <= 14; n++) await plant(this, `${word} ${String(n).padStart(2, '0')}`, n, 10);
});

// ---------- Dashboard
const count = (n: number) => n.toLocaleString('en-US');
const money = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const card = (w: M05World, name: Card) => on(w).dashboard.card(name);
const loaded = (w: M05World, name: Card) => eventually(() => on(w).dashboard.isLoaded(name), true);

Then('the Categories, Plants, Sales and Client Users summaries are displayed', async function (this: M05World) {
  for (const name of ['Categories', 'Plants', 'Sales', 'Client Users']) {
    await eventually(() => on(this).dashboard.headingVisible(name), true, name);
  }
});
Then('only the {string} menu item is highlighted', async function (this: M05World, name: string) {
  await eventually(() => on(this).dashboard.highlightedMenuItems(), [name]);
});
When('I click {string} in the navigation menu', async function (this: M05World, name: string) {
  await on(this).dashboard.clickMenu(name);
});

Then('the dashboard category counts match the Category list', async function (this: M05World) {
  await loaded(this, 'main-categories');
  const main = await card(this, 'main-categories');
  const sub = await card(this, 'sub-categories');
  const rows = await on(this).list.allRows('/admin/categories');
  assert.equal(main, count(rows.filter(r => r[2] === '—').length), 'Main category count');
  assert.equal(sub, count(rows.filter(r => r[2] !== '—').length), 'Sub-category count');
});

Then('the dashboard plant counts match the Plant list and only quantities below 5 are Low',
  async function (this: M05World) {
    await loaded(this, 'total-plants');
    const total = await card(this, 'total-plants');
    const low = await card(this, 'low-stock');
    const rows = await on(this).list.allRows('/admin/plants');
    assert.equal(total, count(rows.length), 'Total plants');
    // The quantity cell holds the number and, for low stock, the word "Low".
    const wrong = rows.filter(r => r[3].includes('Low') !== (parseInt(r[3].replace(/,/g, ''), 10) < 5));
    assert.deepEqual(wrong.map(r => r[0]), [], 'BUG-M05-04: wrong "Low" badge (quantity 5 is not Low stock)');
    assert.equal(low, count(rows.filter(r => r[3].includes('Low')).length), 'Low stock count');
  });

Then('the dashboard sales count and revenue match the Sales list', async function (this: M05World) {
  await loaded(this, 'total-sales');
  const total = await card(this, 'total-sales');
  const revenue = await card(this, 'total-revenue');
  const rows = await on(this).list.allRows('/admin/sales');
  assert.equal(total, count(rows.length), 'Total sales');
  const cents = rows.reduce((sum, r) => sum + Math.round(Number(r[2].replace(/,/g, '')) * 100), 0);
  assert.equal(revenue, money(cents / 100), 'Total revenue');
});

Then('the dashboard user counts match the User list without Admin accounts', async function (this: M05World) {
  await loaded(this, 'total-users');
  const shown = [await card(this, 'total-users'), await card(this, 'active-users'), await card(this, 'inactive-users')];
  const { list } = on(this);
  const all = await list.allRows('/admin/users');
  const active = await list.allRows('/admin/users?status=ACTIVE');
  const inactive = await list.allRows('/admin/users?status=INACTIVE');
  assert.ok(!all.some(r => r[0] === credentials('admin').username), 'Admin account is listed');
  assert.deepEqual(shown, [all, active, inactive].map(rows => count(rows.length)));
});

Then('the Admin login page is shown without summary counts', async function (this: M05World) {
  await eventually(() => on(this).login.loginTitle.innerText(), 'Admin Login');
  await eventually(() => on(this).dashboard.cardCount('total-plants'), 0);
});
Then('the top bar shows the application name {string}', async function (this: M05World, name: string) {
  const { dashboard } = on(this);
  await eventually(async () => (await dashboard.applicationName()).includes(name), true,
    'BUG-M05-03: the top bar shows "' + (await dashboard.applicationName()) + '"');
});
Then('each of the "View categories", "View plants" and "View sales" links opens its list page',
  async function (this: M05World) {
    for (const name of ['categories', 'plants', 'sales'] as CardLink[]) {
      await on(this).dashboard.open();
      await on(this).dashboard.openCardLink(name);
      await address(this, '/admin/' + name);
    }
  });
When('I click the "View users" link on the dashboard', async function (this: M05World) {
  await on(this).dashboard.openCardLink('users');
});
Then('the Users page is opened', async function (this: M05World) {
  await address(this, '/admin/users', 'BUG-M05-01: "View users" opens the wrong page');
});
Then('the total revenue is shown with a thousands separator', async function (this: M05World) {
  const sales = await listAll(this, '/api/admin/sales');
  const cents = sales.reduce((sum, s) => sum + Math.round(Number(s.totalPrice) * 100), 0);
  // With only this case's sale (3 x 1234.56) the expected text is 3,703.68.
  await eventually(() => card(this, 'total-revenue'), money(cents / 100));
  assert.match(await card(this, 'total-revenue'), /^\d{1,3}(,\d{3})+\.\d{2}$/);
});
When('the dashboard summary cannot be loaded and I reload the page', async function (this: M05World) {
  await on(this).dashboard.blockSummary();
  await on(this).dashboard.reload();
});
Then('all summary values show a dash and an error message is shown', async function (this: M05World) {
  await eventually(() => on(this).dashboard.allValues(), Array(9).fill('–'));
  await showsText(this, 'Cannot reach the server');
});

// ---------- Plant Details
When('I open the details page of that plant', async function (this: M05World) {
  await open(this, '/client/plants/' + this.plant!.id);
  await eventually(() => on(this).details.isShown(), true, 'Plant details are not visible');
});
Then('the name {string}, category {string} and price {string} are shown',
  async function (this: M05World, name: string, categoryPath: string, price: string) {
    await eventually(() => on(this).details.plantName(), name);
    await eventually(() => on(this).details.category(), categoryPath);
    await eventually(() => on(this).details.price(), price);
  });
Then('the stock badge {string} is {string}', async function (this: M05World, text: string, colour: string) {
  await eventually(() => on(this).details.badgeText(), text);
  assert.equal(await on(this).details.badgeColour(), COLOURS[colour]);
});
Then('the Buy button is enabled', async function (this: M05World) {
  assert.equal(await on(this).details.isBuyEnabled(), true);
});
Then('the Buy button is disabled', async function (this: M05World) {
  assert.equal(await on(this).details.isBuyDisabled(), true);
});
Then('no exact stock quantity is shown', async function (this: M05World) {
  assert.doesNotMatch(await on(this).details.detailsText(), /\d+ left/);
});
When('I click Back to Catalog', async function (this: M05World) {
  await on(this).details.backToCatalog();
});
Then('the Plant Catalog is displayed', async function (this: M05World) {
  await eventually(() => on(this).catalog.heading(), 'Plant Catalog');
});
Then('the "Plant not found" page is shown without a Buy button', async function (this: M05World) {
  await eventually(() => on(this).details.notFoundMessage(), 'Plant not found');
  assert.equal(await on(this).details.isBuyVisible(), false);
});
Then('the page explains that the plant may have been removed', async function (this: M05World) {
  await showsText(this, 'The plant may have been removed or the link is incorrect.');
});
When('I search {string} sorted by price on page {int}, open a plant and click Back to Catalog',
  async function (this: M05World, word: string, pageNumber: number) {
    const search = `/client/plants?search=${word}&categoryId=${this.subCategoryId}` +
      `&page=${pageNumber}&sortBy=price&sortDir=desc`;
    await open(this, search);
    await on(this).catalog.openFirstPlant();
    await eventually(() => on(this).details.isShown(), true, 'Plant details are not visible');
    await on(this).details.backToCatalog();
    this.attach(search, 'text/plain');
  });
Then('the same search, filter, sort and page are shown again', async function (this: M05World) {
  await address(this, `/client/plants?search=Fern&categoryId=${this.subCategoryId}&page=2&sortBy=price&sortDir=desc`);
});
Then('the browser tab title is {string}', async function (this: M05World, title: string) {
  await eventually(() => on(this).details.title(), title);
});
When('I click Buy as a Guest and log in', async function (this: M05World) {
  await on(this).details.clickBuy();
  await page(this).waitForURL('**/client/login**');
  await fillLogin(this, 'client');
});
Then('the Buy page of that plant is opened', async function (this: M05World) {
  await address(this, `/client/plants/${this.plant!.id}/buy`);
});

// ---------- Client header and session
Then('the header shows only the Login and Register links', async function (this: M05World) {
  await headerShows(this, 'header-login');
  await headerShows(this, 'header-register');
  for (const item of ['header-username', 'header-my-purchases', 'header-logout'] as HeaderItem[]) {
    await headerHides(this, item);
  }
});
Then('the header shows the username, My Purchases and Logout', async function (this: M05World) {
  await eventually(() => on(this).header.username(), credentials('client').username);
  await headerShows(this, 'header-my-purchases');
  await headerShows(this, 'header-logout');
  await headerHides(this, 'header-login');
  await headerHides(this, 'header-register');
});
When('I click Logout in the header', async function (this: M05World) {
  await on(this).header.logout();
});
When('I click My Purchases in the header', async function (this: M05World) {
  await on(this).header.openMyPurchases();
});
Then('only the {string} header link is highlighted', async function (this: M05World, name: string) {
  await eventually(() => on(this).header.highlightedLinks(), [name]);
});
Then('the "Page not found" page is shown with status 404', async function (this: M05World) {
  assert.equal(this.pageStatus, 404);
  await showsText(this, 'Page not found');
  await showsText(this, 'Go to Plant Catalog');
});
When('I log out in a second tab and click My Purchases in the first tab', async function (this: M05World) {
  const second = pagesFor(await this.context!.newPage());
  await second.header.goto('/client/plants');
  await second.header.logout();
  await eventually(() => second.header.isVisible('header-login'), true);
  await page(this).bringToFront();
  await on(this).header.openMyPurchases();
  await page(this).waitForURL('**/client/login**');
  await eventually(() => on(this).login.loginTitle.isVisible(), true);
});
When('the Admin deactivates my account and I click My Purchases', async function (this: M05World) {
  const user = (await listAll(this, '/api/admin/users')).find(u => u.username === credentials('client').username);
  await adminCall(this, 'PATCH', `/api/admin/users/${user.id}/deactivate`);
  await on(this).header.openMyPurchases();
});
Then('I see the message {string}', async function (this: M05World, message: string) {
  await showsText(this, message,
    message.startsWith('Your session') ? 'BUG-M05-02: no "session expired" message' : '');
});
