import { BasePage } from './BasePage';

export type Card =
  | 'main-categories' | 'sub-categories' | 'total-plants' | 'low-stock'
  | 'total-sales' | 'total-revenue' | 'total-users' | 'active-users' | 'inactive-users';
export type CardLink = 'categories' | 'plants' | 'sales' | 'users';

/** Admin Dashboard, with the Admin menu and top bar (SRS 6.2). */
export class DashboardPage extends BasePage {
  private readonly brand = this.page.locator('.admin-topbar .navbar-brand');
  private readonly activeMenu = this.page.locator('#admin-menu .nav-link.active');
  private readonly menu = this.page.locator('#admin-menu');

  open() {
    return this.goto('/admin/dashboard');
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }

  async card(name: Card): Promise<string> {
    return (await this.byTestId('dashboard-' + name).innerText()).trim();
  }

  /** True when the summary numbers have arrived. */
  async isLoaded(name: Card): Promise<boolean> {
    return /\d/.test(await this.card(name));
  }

  cardCount(name: Card): Promise<number> {
    return this.byTestId('dashboard-' + name).count();
  }

  async allValues(): Promise<string[]> {
    return (await this.page.locator('.dashboard-stats dd').allInnerTexts()).map(t => t.trim());
  }

  headingVisible(name: string): Promise<boolean> {
    return this.page.getByRole('heading', { name, exact: true }).isVisible();
  }

  async openCardLink(name: CardLink): Promise<void> {
    await this.byTestId('dashboard-link-' + name).click();
  }

  async clickMenu(name: string): Promise<void> {
    await this.menu.getByRole('link', { name }).click();
  }

  async highlightedMenuItems(): Promise<string[]> {
    return (await this.activeMenu.allInnerTexts()).map(t => t.trim());
  }

  async applicationName(): Promise<string> {
    return (await this.brand.innerText()).trim();
  }

  /** Makes the summary request fail, to test the error state. */
  async blockSummary(): Promise<void> {
    await this.page.route('**/api/admin/dashboard/summary', route => route.abort());
  }
}
