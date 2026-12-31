import { When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { ScenarioWorld } from '../../support/world';
When('I open the Admin application', async function (this: ScenarioWorld) {
  const page = await this.usePage();
  const response = await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  assert.ok(response, 'Navigation did not return a response');
  assert.ok(response.status() < 500, `Admin page returned HTTP ${response.status()}`);
});
Then('the Admin application renders visible content', async function (this: ScenarioWorld) {
  assert.ok(this.page, 'Browser page is missing');
  await this.page.locator('body').waitFor({ state: 'visible' });
  assert.ok((await this.page.locator('body').innerText()).trim().length > 0, 'Admin page body is empty');
});
