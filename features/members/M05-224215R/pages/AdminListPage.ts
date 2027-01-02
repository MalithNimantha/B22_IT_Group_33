import { BasePage } from './BasePage';
import { eventually } from '../steps/wait';

/** The Admin list pages (Categories, Plants, Sales, Users) have the same table layout. */
export class AdminListPage extends BasePage {
  private readonly rows = this.page.locator('table tbody tr');
  private readonly nextButton = this.page.getByRole('button', { name: 'Next page' });

  /** Opens a list and returns the cell texts of every row on every page. */
  async allRows(address: string): Promise<string[][]> {
    await this.goto(address);
    const all: string[][] = [];
    for (;;) {
      await eventually(async () => (await this.byTestId('list-summary').innerText()) !== '', true,
        'List did not load');
      all.push(...await this.rows.evaluateAll(trs =>
        trs.map(tr => Array.from((tr as HTMLTableRowElement).cells, c => c.innerText.trim()))));
      if (await this.nextButton.count() === 0 || await this.nextButton.isDisabled()) return all;
      const firstId = () => this.rows.first().getAttribute('data-id');
      const old = await firstId();
      await this.nextButton.click();
      await eventually(async () => (await firstId()) !== old, true);
    }
  }
}
