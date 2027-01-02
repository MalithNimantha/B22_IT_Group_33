import { BasePage } from './BasePage';

/** Login page. The Admin App and the Client App use the same field names. */
export class LoginPage extends BasePage {
  private readonly username = this.byTestId('login-username');
  private readonly password = this.byTestId('login-password');
  private readonly loginButton = this.byTestId('login-submit');
  readonly loginTitle = this.byTestId('login-title');

  async enter(username: string, password: string): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
  }

  passwordType(): Promise<string | null> {
    return this.password.getAttribute('type');
  }

  async submit(): Promise<void> {
    await this.loginButton.click();
  }
}
