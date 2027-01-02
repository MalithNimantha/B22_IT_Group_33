import { BasePage } from './BasePage';

/** Client Plant Details page (SRS 7.4), including the "Plant not found" view. */
export class PlantDetailsPage extends BasePage {
  private readonly details = this.byTestId('plant-details');
  private readonly badge = this.byTestId('stock-badge');
  private readonly buyButton = this.byTestId('buy-button');

  open(id: number | string) {
    return this.goto('/client/plants/' + id);
  }

  isShown() { return this.details.isVisible(); }
  detailsText() { return this.details.innerText(); }
  plantName() { return this.byTestId('plant-name').innerText(); }
  category() { return this.byTestId('plant-category').innerText(); }
  price() { return this.byTestId('plant-price').innerText(); }
  badgeText() { return this.badge.innerText(); }
  badgeColour() { return this.badge.evaluate(e => getComputedStyle(e).backgroundColor); }
  isBuyEnabled() { return this.buyButton.isEnabled(); }
  isBuyDisabled() { return this.buyButton.isDisabled(); }
  isBuyVisible() { return this.buyButton.isVisible(); }
  notFoundMessage() { return this.byTestId('not-found-message').innerText(); }

  async clickBuy(): Promise<void> {
    await this.buyButton.click();
  }

  async backToCatalog(): Promise<void> {
    await this.byTestId('back-to-catalog').click();
  }
}
