import type { ScenarioWorld } from '../../../support/world';

export type RegistrationObservation = {
  pagePath: string; submittedBy: 'Playwright browser UI'; endpoint: string;
  httpStatus: number; success: boolean | null; responseBodyAvailable: boolean; message: string | null;
};

/** Register a missing named fixture through the real Client page. No synthetic UI headers. */
export async function registerNamedClientThroughUi(
  world: ScenarioWorld, username: string, password: string, fullName: string, email: string,
): Promise<RegistrationObservation> {
  await world.usePage(); // shared browser lifecycle remains owned by the World
  const context = await world.browser!.newContext({ baseURL: process.env.BASE_URL || 'http://localhost:8083' });
  try {
    const page = await context.newPage();
    await page.goto('/client/register', { waitUntil: 'domcontentloaded' });
    if (new URL(page.url()).pathname !== '/client/register')
      throw new Error('Client registration page did not open');
    await page.locator('input[name=fullName]').fill(fullName);
    await page.locator('input[name=email]').fill(email);
    await page.locator('input[name=username]').fill(username);
    await page.locator('input[name=password]').fill(password);
    await page.locator('input[name=confirmPassword]').fill(password);
    const responsePromise = page.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/client/public/auth/register' &&
      response.request().method() === 'POST', { timeout: 10000 });
    await page.getByRole('button', { name: 'Register', exact: true }).click();
    const response = await responsePromise;
    let body: any;
    try { body = await response.json(); } catch { body = null; }
    return { pagePath: '/client/register', submittedBy: 'Playwright browser UI',
      endpoint: '/api/client/public/auth/register', httpStatus: response.status(),
      success: typeof body?.success === 'boolean' ? body.success : null,
      responseBodyAvailable: body !== null,
      message: typeof body?.message === 'string' ? body.message : null };
  } finally { await context.close(); }
}
