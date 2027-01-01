import { Given, Then, When } from '@cucumber/cucumber';
import type { ScenarioWorld } from '../../../support/world';
import {
  Blocked, api, authenticate, createPlant, newPlantName, requireCategory, state,
} from './batch_04_helpers';

async function prepare(world: ScenarioWorld, action: () => Promise<void>): Promise<'pending' | void> {
  try {
    await action();
  } catch (error) {
    if (error instanceof Blocked) {
      await world.attach(JSON.stringify({ classification: 'Blocked', reason: error.message }), 'application/json');
      return 'pending';
    }
    throw error;
  }
}

Given('M04 admin access is available', async function (this: ScenarioWorld) {
  if (!process.env.M04_ADMIN_USERNAME || !process.env.M04_ADMIN_PASSWORD) {
    await this.attach('Blocked: M04_ADMIN_USERNAME and M04_ADMIN_PASSWORD are required.', 'text/plain');
    return 'pending';
  }
});

Given('I have M04 admin access', async function (this: ScenarioWorld) {
  return prepare(this, () => authenticate(this));
});

Given('I have M04 admin access and a category for UI creation', async function (this: ScenarioWorld) {
  return prepare(this, async () => {
    await authenticate(this);
    await requireCategory(this);
  });
});

Given('I have a unique M04 plant fixture', async function (this: ScenarioWorld) {
  return prepare(this, async () => {
    await requireCategory(this);
    state(this).fixtureName = newPlantName();
  });
});

Given('I have a created M04 plant fixture', async function (this: ScenarioWorld) {
  return prepare(this, async () => {
    await authenticate(this);
    await requireCategory(this);
    await createPlant(this);
  });
});

When('I authenticate as the M04 admin', async function (this: ScenarioWorld) {
  return prepare(this, () => authenticate(this));
});

When('I request the Plant Management list without authentication', async function (this: ScenarioWorld) {
  state(this).result = await api(this, 'GET', '/api/admin/plants', undefined, false);
});

When('I request the Plant Management list', async function (this: ScenarioWorld) {
  state(this).result = await api(this, 'GET', '/api/admin/plants');
});

When('I create the M04 plant through the API', async function (this: ScenarioWorld) {
  return prepare(this, async () => {
    const name = state(this).fixtureName;
    if (!name) throw new Blocked('Unique M04 plant fixture name is missing');
    await createPlant(this, name);
  });
});

When('I read the created M04 plant through the API', async function (this: ScenarioWorld) {
  const plant = state(this).plant;
  if (!plant) throw new Error('M04 plant fixture is missing');
  state(this).result = await api(this, 'GET', `/api/admin/plants/${plant.id}`);
});

When('I update the M04 plant through the API', async function (this: ScenarioWorld) {
  const plant = state(this).plant;
  if (!plant) throw new Error('M04 plant fixture is missing');
  state(this).result = await api(this, 'PUT', `/api/admin/plants/${plant.id}`, {
    name: `${plant.name} updated`,
    categoryId: plant.categoryId,
    price: 375,
    quantity: 8,
  });
});

When('I delete the M04 plant through the API', async function (this: ScenarioWorld) {
  const plant = state(this).plant;
  if (!plant) throw new Error('M04 plant fixture is missing');
  state(this).result = await api(this, 'DELETE', `/api/admin/plants/${plant.id}`);
});

When('I read the deleted M04 plant through the API', async function (this: ScenarioWorld) {
  const plant = state(this).plant;
  if (!plant) throw new Error('M04 plant fixture is missing');
  state(this).result = await api(this, 'GET', `/api/admin/plants/${plant.id}`);
});

When('I create a plant without a name through the API', async function (this: ScenarioWorld) {
  const categoryId = state(this).categoryId ?? await requireCategory(this);
  state(this).result = await api(this, 'POST', '/api/admin/plants', {
    categoryId, price: 250, quantity: 5,
  });
});

When('I create a plant with a negative price through the API', async function (this: ScenarioWorld) {
  const categoryId = state(this).categoryId ?? await requireCategory(this);
  state(this).result = await api(this, 'POST', '/api/admin/plants', {
    name: newPlantName(), categoryId, price: -1, quantity: 5,
  });
});

When('I create a plant with a negative quantity through the API', async function (this: ScenarioWorld) {
  const categoryId = state(this).categoryId ?? await requireCategory(this);
  state(this).result = await api(this, 'POST', '/api/admin/plants', {
    name: newPlantName(), categoryId, price: 250, quantity: -1,
  });
});

When('I create the M04 plant name a second time through the API', async function (this: ScenarioWorld) {
  const plant = state(this).plant;
  if (!plant) throw new Error('M04 plant fixture is missing');
  state(this).result = await api(this, 'POST', '/api/admin/plants', {
    name: plant.name,
    categoryId: plant.categoryId,
    price: plant.price,
    quantity: plant.quantity,
  });
});

When('I search plants for the M04 fixture', async function (this: ScenarioWorld) {
  const name = state(this).plant?.name;
  if (!name) throw new Error('M04 plant fixture is missing');
  state(this).result = await api(this, 'GET',
    `/api/admin/plants?search=${encodeURIComponent(name)}&size=100`);
});

Given('the M04 Plant Management known bug details are not available', async function (this: ScenarioWorld) {
  await this.attach('Blocked: no confirmed M04 defect ID or expected regression behavior was supplied.', 'text/plain');
});

Then('this regression scenario remains blocked pending a confirmed defect', function () {
  return 'pending';
});
