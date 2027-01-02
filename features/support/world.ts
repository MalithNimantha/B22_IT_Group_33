import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import { chromium, request, type APIRequestContext, type APIResponse, type Browser, type BrowserContext, type Page } from 'playwright';
import { baseUrl, headless } from './config';
export class ScenarioWorld extends World {
  api?: APIRequestContext;
  apiResponse?: APIResponse;
  apiResponseBody?: unknown;
  catalogPageOneIds?: Array<number | string>;
  browser?: Browser;
  context?: BrowserContext;
  page?: Page;
  adminContext?: BrowserContext;
  adminPage?: Page;
  catalogFixturePlants: string[] = [];
  catalogFixtureCategories: string[] = [];
  catalogCategoryIds = new Map<string, string>();
  catalogFilterCategoryId?: string;
  constructor(options: IWorldOptions) { super(options); }
  async useApi(): Promise<APIRequestContext> {
    this.api ??= await request.newContext({ baseURL: baseUrl });
    return this.api;
  }
  async usePage(): Promise<Page> {
    if (!this.page) {
      this.browser ??= await chromium.launch({ headless, channel: process.env.BROWSER_CHANNEL || 'chrome' });
      this.context ??= await this.browser.newContext({ baseURL: baseUrl });
      this.page = await this.context.newPage();
    }
    return this.page;
  }
  async useAdminPage(): Promise<Page> {
    if (!this.adminPage) {
      this.browser ??= await chromium.launch({ headless, channel: process.env.BROWSER_CHANNEL || 'chrome' });
      this.adminContext ??= await this.browser.newContext({ baseURL: baseUrl });
      this.adminPage = await this.adminContext.newPage();
    }
    return this.adminPage;
  }
  async cleanup(): Promise<void> {
    await this.context?.close();
    await this.adminContext?.close();
    await this.browser?.close();
    await this.api?.dispose();
  }
}
setWorldConstructor(ScenarioWorld);

