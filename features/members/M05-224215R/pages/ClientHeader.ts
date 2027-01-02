import { BasePage } from './BasePage';

export type HeaderItem =
  | 'header-login' | 'header-register' | 'header-username' | 'header-my-purchases' | 'header-logout';

/** The header shown on every Client App page (SRS 7.1). */
export class ClientHeader extends BasePage {
  private readonly activeLink = this.page.locator('header .nav-link.active');

  isVisible(item: HeaderItem): Promise<boolean> {
    return this.byTestId(item).isVisible();
  }

  count(item: HeaderItem): Promise<number> {
    return this.byTestId(item).count();
  }

  username(): Promise<string> {
    return this.byTestId('header-username').innerText();
  }

  async logout(): Promise<void> {
    await this.byTestId('header-logout').click();
  }

  async openMyPurchases(): Promise<void> {
    await this.byTestId('header-my-purchases').click();
  }

  async highlightedLinks(): Promise<string[]> {
    return (await this.activeLink.allInnerTexts()).map(t => t.trim());
  }
}
