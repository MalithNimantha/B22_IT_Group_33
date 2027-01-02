import type { Page } from 'playwright';

/** Parent of all page objects: things every page of the application has. */
export class BasePage {
  constructor(protected readonly page: Page) {}

  byTestId(id: string) {
    return this.page.locator(`[data-testid="${id}"]`);
  }

  async goto(address: string): Promise<number | undefined> {
    return (await this.page.goto(address))?.status();
  }

  /** Path and query of the current address, for example /admin/users. */
  address(): string {
    const url = new URL(this.page.url());
    return url.pathname + url.search;
  }

  title(): Promise<string> {
    return this.page.title();
  }

  heading(): Promise<string> {
    return this.byTestId('page-title').innerText();
  }

  async hasText(text: string): Promise<boolean> {
    return (await this.page.locator('body').innerText()).includes(text);
  }
}
