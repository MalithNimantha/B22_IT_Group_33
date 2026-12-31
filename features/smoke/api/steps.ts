import { When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { APIResponse } from 'playwright';
import type { ScenarioWorld } from '../../support/world';
When('I request the health endpoint', async function (this: ScenarioWorld) {
  const api = await this.useApi();
  (this as ScenarioWorld & { health?: APIResponse }).health = await api.get('/api/health');
});
Then('the health endpoint reports success', async function (this: ScenarioWorld) {
  const response = (this as ScenarioWorld & { health?: APIResponse }).health;
  assert.ok(response, 'Health response is missing');
  assert.equal(response.status(), 200);
  const body: unknown = await response.json();
  assert.ok(body && typeof body === 'object' && 'success' in body && body.success === true);
});
