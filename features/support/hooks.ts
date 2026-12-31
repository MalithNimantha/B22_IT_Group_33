import { After, Status } from '@cucumber/cucumber';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { ScenarioWorld } from './world';
After(async function (this: ScenarioWorld, scenario) {
  try {
    if (scenario.result?.status === Status.FAILED && this.page) {
      const screenshot = await this.page.screenshot({ fullPage: true });
      const directory = join(process.cwd(), 'screenshots');
      await mkdir(directory, { recursive: true });
      const safeName = scenario.pickle.name.replace(/[^a-z0-9]+/gi, '-').slice(0, 60);
      const path = join(directory, `${safeName}-${randomUUID()}.png`);
      await writeFile(path, screenshot);
      await this.attach(screenshot, 'image/png');
      console.error(`Failure screenshot: ${path}`);
    }
  } finally { await this.cleanup(); }
});
