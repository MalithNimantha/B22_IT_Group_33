import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { adminCall, adminSale, call, clientPurchase, listAll, login, plant, type M05World, type Role } from './world';

const SUMMARY = '/api/admin/dashboard/summary';
const data = (w: M05World) => w.result!.body.data;

// ---------- Arrange
Given('I have an {string} token', async function (this: M05World, role: Role) {
  this.token = await login(this, role);
});
Given('I have a {string} token', async function (this: M05World, role: Role) {
  this.token = await login(this, role);
});
Given('I have no token', function (this: M05World) { this.token = undefined; });
Given('I have an invalid token', function (this: M05World) { this.token = 'invalid.token.value'; });

Given('the plant {string} exists with price {float} and quantity {int}',
  async function (this: M05World, name: string, price: number, quantity: number) {
    await plant(this, name, price, quantity);
  });

Given('an Admin sale and a Client purchase exist', async function (this: M05World) {
  await adminSale(this, (await plant(this, 'M01 Fern Alpha', 12.5, 10)).id, 2);
  await clientPurchase(this, (await plant(this, 'M01 Fern Low', 9, 3)).id, 1);
});

Given('I have noted the plant counts on the dashboard summary', async function (this: M05World) {
  this.before = (await adminCall(this, 'GET', SUMMARY)).plants;
});

// ---------- Act
When('I send a GET request to {string}', async function (this: M05World, path: string) {
  this.result = await call(this, 'GET', path, this.token);
});
When('I request the public details of that plant', async function (this: M05World) {
  this.result = await call(this, 'GET', '/api/client/public/plants/' + this.plant!.id, this.token);
});
When('I create the plant {string} with quantity {int}',
  async function (this: M05World, name: string, quantity: number) {
    const old = (await listAll(this, '/api/admin/plants')).find(p => p.name === name);
    assert.ok(!old, name + ' already exists. Delete it first, because this case needs a new plant.');
    await plant(this, name, 10, quantity);
  });

// ---------- Assert
Then('the response status is {int}', function (this: M05World, status: number) {
  assert.equal(this.result!.status, status, this.result!.text);
});
Then('the response reports success with a message', function (this: M05World) {
  assert.equal(this.result!.body.success, true);
  assert.ok(this.result!.body.message);
});
Then('the request succeeds with message {string}', function (this: M05World, message: string) {
  assert.equal(this.result!.body.success, true);
  assert.equal(this.result!.body.message, message);
});
Then('the request fails with message {string} and no data', function (this: M05World, message: string) {
  assert.equal(this.result!.body.success, false);
  assert.equal(this.result!.body.message, message);
  assert.ok(!this.result!.body.data, 'No data should be returned');
});

Then('the summary has whole-number category, plant, sales and user counts', function (this: M05World) {
  const d = data(this);
  const counts = [d.categories.mainCategories, d.categories.subCategories, d.plants.total, d.plants.lowStock,
    d.sales.total, d.users.total, d.users.active, d.users.inactive];
  for (const value of counts) assert.ok(Number.isInteger(value) && value >= 0, 'Bad count: ' + value);
  assert.equal(typeof d.sales.revenue, 'number');
});

Then('total plants increased by {int}', async function (this: M05World, increase: number) {
  const now = (await adminCall(this, 'GET', SUMMARY)).plants;
  assert.equal(now.total, this.before!.total + increase);
});
Then('low stock increased by {int}', async function (this: M05World, increase: number) {
  const now = (await adminCall(this, 'GET', SUMMARY)).plants;
  assert.equal(now.lowStock, this.before!.lowStock + increase);
});

Then('the summary revenue has two decimals and equals the sum of all sales', async function (this: M05World) {
  const sales = await listAll(this, '/api/admin/sales');
  const cents = sales.reduce((sum, s) => sum + Math.round(Number(s.totalPrice) * 100), 0);
  assert.equal(data(this).sales.total, sales.length);
  assert.equal(Math.round(data(this).sales.revenue * 100), cents);
  assert.match(this.result!.text, /"revenue":\d+\.\d{2}\b/, 'Revenue is not written with two decimals');
});

Then('the plant details are name {string}, category {string} and price {float}',
  function (this: M05World, name: string, categoryPath: string, price: number) {
    assert.equal(data(this).name, name);
    assert.equal(data(this).categoryPath, categoryPath);
    assert.equal(Number(data(this).price), price);
  });
Then('the plant name in the response is {string}', function (this: M05World, name: string) {
  assert.equal(this.result!.body.success, true);
  assert.equal(data(this).name, name);
});
Then('the stock status is {string} with label {string}', function (this: M05World, status: string, label: string) {
  assert.equal(data(this).stockStatus, status);
  assert.equal(data(this).stockLabel, label);
});
Then('the plant cannot be bought and no available quantity is shown', function (this: M05World) {
  assert.equal(data(this).canBuy, false);
  assert.ok(data(this).availableQuantity == null);
});
Then('the plant can be bought and no available quantity is shown', function (this: M05World) {
  assert.equal(data(this).canBuy, true);
  assert.ok(data(this).availableQuantity == null);
});
Then('the plant can be bought and the available quantity is {int}', function (this: M05World, quantity: number) {
  assert.equal(data(this).canBuy, true);
  assert.equal(data(this).availableQuantity, quantity);
});
Then('the application and database are {string}', function (this: M05World, state: string) {
  assert.deepEqual(data(this), { status: state, database: state });
});
