import { BasePage } from './BasePage';

/** Client Plant Catalog page (SRS 7.3). */
export class CatalogPage extends BasePage {
  async openFirstPlant(): Promise<void> {
    await this.page.locator('.plant-card a.plant-name').first().click();
  }
}
