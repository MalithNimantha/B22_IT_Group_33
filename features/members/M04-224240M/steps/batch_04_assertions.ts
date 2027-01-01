import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { ScenarioWorld } from '../../../support/world';
import {
  asRecord, check, plantFrom, responseData, state,
} from './batch_04_helpers';
import {
  createPlantThroughUi, editPlantThroughUi, openPlantManagement,
  plantRow, requestDelete, searchPlant, submitEmptyPlantForm,
} from './batch_04_ui_helpers';

Then('the M04 authentication response contains a token', async function (this: ScenarioWorld) {
  assert.ok(state(this).token, 'Admin access token was not stored in this scenario world');
});

Then('the M04 API response is unauthorized', function (this: ScenarioWorld) {
  const result = state(this).result;
  assert.ok(result, 'No M04 API response was captured');
  assert.ok([401, 403].includes(result.status), `Expected 401/403, got HTTP ${result.status}`);
});

Then('the M04 API response is successful', function (this: ScenarioWorld) {
  const result = state(this).result;
  assert.ok(result, 'No M04 API response was captured');
  assert.equal(result.status, 200);
});

Then('the M04 API response contains a plant list', function (this: ScenarioWorld) {
  const result = state(this).result;
  assert.ok(result, 'No M04 API response was captured');
  const data = asRecord(responseData(result.body));
  assert.ok(Array.isArray(data?.content) || Array.isArray(responseData(result.body)),
    'Plant list response does not contain an array or paginated content');
});

Then('the M04 API response contains the created plant', function (this: ScenarioWorld) {
  const result = state(this).result;
  const expected = state(this).plant;
  assert.ok(result, 'No M04 API response was captured');
  assert.ok(expected, 'M04 plant fixture is missing');
  assert.ok([200, 201].includes(result.status), `Expected plant success, got HTTP ${result.status}`);
  const response = responseData(result.body);
  const page = asRecord(response);
  const rows = Array.isArray(page?.content) ? page.content : [];
  const actual = plantFrom(response) ??
    rows.map(plantFrom).find(plant => plant?.id === expected.id);
  assert.ok(actual, 'Response does not contain a plant record');
  check(this, 'plant id', expected.id, actual.id);
  check(this, 'plant name', expected.name, actual.name);
});

Then('the M04 API response contains the updated plant', function (this: ScenarioWorld) {
  const result = state(this).result;
  const original = state(this).plant;
  assert.ok(result, 'No M04 API response was captured');
  assert.ok(original, 'M04 plant fixture is missing');
  assert.ok([200, 201].includes(result.status), `Expected update success, got HTTP ${result.status}`);
  const actual = plantFrom(result.body);
  assert.ok(actual, 'Update response does not contain a plant record');
  check(this, 'updated plant name', `${original.name} updated`, actual.name);
  check(this, 'updated plant price', 375, actual.price);
  check(this, 'updated plant quantity', 8, actual.quantity);
});

Then('the M04 API response confirms deletion', function (this: ScenarioWorld) {
  const result = state(this).result;
  assert.ok(result, 'No M04 API response was captured');
  assert.ok([200, 204].includes(result.status), `Expected delete success, got HTTP ${result.status}`);
});

Then('the M04 API response reports the plant is missing', function (this: ScenarioWorld) {
  const result = state(this).result;
  assert.ok(result, 'No M04 API response was captured');
  assert.equal(result.status, 404);
});

Then('the M04 API response reports invalid input', function (this: ScenarioWorld) {
  const result = state(this).result;
  assert.ok(result, 'No M04 API response was captured');
  assert.ok([400, 422].includes(result.status),
    `Expected validation status 400/422, got HTTP ${result.status}`);
});

Then('the M04 API response reports a duplicate conflict', function (this: ScenarioWorld) {
  const result = state(this).result;
  assert.ok(result, 'No M04 API response was captured');
  assert.ok([400, 409, 422].includes(result.status),
    `Expected duplicate validation status 400/409/422, got HTTP ${result.status}`);
});

Given('I open the M04 Plant Management page', async function (this: ScenarioWorld) {
  try {
    await openPlantManagement(this);
  } catch (error) {
    if (error instanceof Error && error.name === 'Blocked') {
      await this.attach(JSON.stringify({ classification: 'Blocked', reason: error.message }), 'application/json');
      return 'pending';
    }
    throw error;
  }
});

async function runUiStep(
  world: ScenarioWorld,
  action: () => Promise<void>,
): Promise<'pending' | void> {
  try {
    await action();
  } catch (error) {
    if (error instanceof Error && error.name === 'Blocked') {
      await world.attach(JSON.stringify({ classification: 'Blocked', reason: error.message }), 'application/json');
      return 'pending';
    }
    throw error;
  }
}

Then('the M04 Plant Management page and plant table are visible', async function (this: ScenarioWorld) {
  assert.ok(this.page, 'M04 browser page was not created');
  await this.page.locator('table').first().waitFor({ state: 'visible' });
});

When('I search the Plant Management list for the M04 fixture', async function (this: ScenarioWorld) {
  const name = state(this).plant?.name;
  assert.ok(name, 'M04 plant fixture is missing');
  assert.ok(this.page, 'M04 browser page was not created');
  await searchPlant(this.page, name);
});

When('I filter the Plant Management list by the M04 fixture category', async function (this: ScenarioWorld) {
  assert.ok(this.page, 'M04 browser page was not created');
  const categoryId = state(this).plant?.categoryId;
  assert.ok(categoryId, 'M04 plant fixture category is missing');
  const filter = this.page.locator('select[name="categoryId"], select[name="category"]').first();
  await filter.selectOption(String(categoryId));
  const apply = this.page.getByRole('button', { name: /filter|search|apply/i });
  if (await apply.count()) await apply.click();
  else await filter.press('Enter');
  await this.page.waitForLoadState('domcontentloaded');
});

Then('the M04 Plant Management list shows the fixture', async function (this: ScenarioWorld) {
  const name = state(this).fixtureName ?? state(this).plant?.name;
  assert.ok(name, 'M04 plant fixture name is missing');
  assert.ok(this.page, 'M04 browser page was not created');
  await plantRow(this.page, name);
});

Then('the M04 Plant Management list shows the updated fixture', async function (this: ScenarioWorld) {
  const name = state(this).fixtureName;
  assert.ok(name, 'Updated M04 plant fixture name is missing');
  assert.ok(this.page, 'M04 browser page was not created');
  await plantRow(this.page, name);
});

When('I create a unique plant through the M04 UI', async function (this: ScenarioWorld) {
  return runUiStep(this, async () => {
    const name = await createPlantThroughUi(this);
    state(this).fixtureName = name;
  });
});

Then('the M04 UI reports the plant was created', async function (this: ScenarioWorld) {
  const name = state(this).fixtureName;
  assert.ok(name, 'Plant creation did not set a fixture name');
  assert.ok(this.page, 'M04 browser page was not created');
  await plantRow(this.page, name);
});

When('I edit the M04 fixture through the UI', async function (this: ScenarioWorld) {
  return runUiStep(this, () => editPlantThroughUi(this));
});

When('I request deletion of the M04 fixture and cancel confirmation', async function (this: ScenarioWorld) {
  const name = state(this).plant?.name;
  assert.ok(name, 'M04 plant fixture is missing');
  assert.ok(this.page, 'M04 browser page was not created');
  await requestDelete(this.page, name, false);
});

Then('the M04 Plant Management list still shows the fixture', async function (this: ScenarioWorld) {
  const name = state(this).plant?.name;
  assert.ok(name, 'M04 plant fixture is missing');
  assert.ok(this.page, 'M04 browser page was not created');
  await plantRow(this.page, name);
});

When('I confirm deletion of the M04 fixture', async function (this: ScenarioWorld) {
  const name = state(this).plant?.name;
  assert.ok(name, 'M04 plant fixture is missing');
  assert.ok(this.page, 'M04 browser page was not created');
  await requestDelete(this.page, name, true);
});

Then('the M04 Plant Management list does not show the fixture', async function (this: ScenarioWorld) {
  const name = state(this).plant?.name;
  assert.ok(name, 'M04 plant fixture is missing');
  assert.ok(this.page, 'M04 browser page was not created');
  await this.page.locator('table tbody tr').filter({ hasText: name }).waitFor({ state: 'detached' });
});

When('I submit the empty M04 plant form', async function (this: ScenarioWorld) {
  return runUiStep(this, async () => {
    await openPlantManagement(this);
    assert.ok(this.page);
    await submitEmptyPlantForm(this.page);
  });
});

Then('the M04 plant form indicates required input', async function (this: ScenarioWorld) {
  assert.ok(this.page, 'M04 browser page was not created');
  const invalidFields = await this.page.locator('input:invalid, select:invalid').count();
  const validationText = this.page.locator('[class*="invalid"], [class*="error"], [role="alert"]');
  assert.ok(invalidFields > 0 || await validationText.count() > 0,
    'Empty plant form did not expose a required-field validation indication');
});

