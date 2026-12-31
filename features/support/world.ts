import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import { chromium, request, type APIRequestContext, type Browser, type BrowserContext, type Page } from 'playwright';
import { baseUrl, headless } from './config';
export class ScenarioWorld extends World {
  api?: APIRequestContext;
  browser?: Browser;
  context?: BrowserContext;
  page?: Page;
  constructor(options: IWorldOptions) { super(options); }
  async useApi(): Promise<APIRequestContext> {
    this.api ??= await request.newContext({ baseURL: baseUrl });
    return this.api;
  }
  async usePage(): Promise<Page> {
    if (!this.page) {
      this.browser = await chromium.launch({ headless, channel: process.env.BROWSER_CHANNEL || 'chrome' });
      this.context = await this.browser.newContext({ baseURL: baseUrl });
      this.page = await this.context.newPage();
    }
    return this.page;
  }
  async cleanup(): Promise<void> {
    await this.context?.close();
    await this.browser?.close();
    await this.api?.dispose();
  }
}
setWorldConstructor(ScenarioWorld);

