import type { Page } from 'playwright';
import { AdminListPage } from './AdminListPage';
import { CatalogPage } from './CatalogPage';
import { ClientHeader } from './ClientHeader';
import { DashboardPage } from './DashboardPage';
import { LoginPage } from './LoginPage';
import { PlantDetailsPage } from './PlantDetailsPage';

/** All page objects for one browser tab. */
export function pagesFor(page: Page) {
  return {
    login: new LoginPage(page),
    dashboard: new DashboardPage(page),
    list: new AdminListPage(page),
    header: new ClientHeader(page),
    details: new PlantDetailsPage(page),
    catalog: new CatalogPage(page),
  };
}
