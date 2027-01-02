import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import type { ScenarioWorld } from '../../../support/world';

const registrationPath = '/api/client/public/auth/register';

type RegistrationData = {
  fullName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  role?: string;
};

// Registration has no delete API. Give this scenario's valid M06 fixture identities
// unique values on each run while preserving duplicate and case-insensitive pairs.
const fixtureNames = new WeakMap<ScenarioWorld, { suffix: string; users: Map<string, string>; emails: Map<string, string> }>();
function fixtureState(world: ScenarioWorld) {
  let state = fixtureNames.get(world);
  if (!state) {
    state = { suffix: randomBytes(4).toString('hex'), users: new Map(), emails: new Map() };
    fixtureNames.set(world, state);
  }
  return state;
}
function uniqueFixtureValue(world: ScenarioWorld, input: string, field: 'username' | 'email'): string {
  const isFixture = field === 'username'
    ? /^m06_[a-z0-9_]+$/i.test(input)
    : /^m06\.[a-z0-9.]+@example\.test$/i.test(input);
  if (!isFixture) return input; // Keep intentionally invalid input unchanged.
  const state = fixtureState(world);
  const map = field === 'username' ? state.users : state.emails;
  const key = input.toLowerCase();
  if (!map.has(key)) {
    const value = field === 'username'
      ? key + '_' + state.suffix
      : key.replace('@', '+' + state.suffix + '@');
    map.set(key, value);
  }
  const value = map.get(key)!;
  return input === input.toUpperCase() ? value.toUpperCase() : value;
}
function uniqueFixtureData(world: ScenarioWorld, values: RegistrationData): RegistrationData {
  return { ...values, username: uniqueFixtureValue(world, values.username, 'username'),
    email: uniqueFixtureValue(world, values.email, 'email') };
}

function registrationData(
  values: Omit<RegistrationData, 'role'>,
  role?: string,
): RegistrationData {
  return {
    ...values,
    ...(role ? { role } : {}),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function record(value: unknown, description: string): Record<string, unknown> {
  assert.ok(isRecord(value), `${description} must be an object`);
  return value;
}

function responseBody(world: ScenarioWorld): Record<string, unknown> {
  assert.ok(world.apiResponse, 'Registration API response is missing');
  return record(world.apiResponseBody, 'Registration API response body');
}

async function submitRegistration(
  world: ScenarioWorld,
  values: RegistrationData,
): Promise<void> {
  const api = await world.useApi();
  world.apiResponse = await api.post(registrationPath, {
    data: uniqueFixtureData(world, values),
    headers: { 'Content-Type': 'application/json' },
  });
  world.apiResponseBody = await world.apiResponse.json();
}

Given(
  'a client account exists with full name {string}, email {string} and username {string}',
  async function (
    this: ScenarioWorld,
    fullName: string,
    email: string,
    username: string,
  ) {
    const values = registrationData({
      fullName,
      email,
      username,
      password: 'Valid@123',
      confirmPassword: 'Valid@123',
    });
    await submitRegistration(this, values);
    assert.equal(this.apiResponse?.status(), 201, 'Could not create the duplicate-account fixture');
    assert.equal(responseBody(this).success, true);
  },
);

Given('I am a guest on the registration page', async function (this: ScenarioWorld) {
  const page = await this.usePage();
  await page.goto('/client/register', { waitUntil: 'domcontentloaded' });
});

When(
  'I register with full name {string}, email {string}, username {string}, password {string} and confirmation {string}',
  async function (
    this: ScenarioWorld,
    fullName: string,
    email: string,
    username: string,
    password: string,
    confirmPassword: string,
  ) {
    const page = await this.usePage();
    const values = uniqueFixtureData(this, registrationData({ fullName, email, username, password, confirmPassword }));
    await page.getByLabel('Full Name').fill(values.fullName);
    await page.getByLabel('Email').fill(values.email);
    await page.getByLabel('Username').fill(values.username);
    await page.getByTestId('register-password').fill(values.password);
    await page.getByTestId('register-confirm-password').fill(values.confirmPassword);
    await page.getByRole('button', { name: 'Register', exact: true }).click();
  },
);

Then(
  'I am redirected to the client login page with the registration success message',
  async function (this: ScenarioWorld) {
    assert.ok(this.page, 'Browser page is missing');
    await this.page.waitForURL((url) => url.pathname === '/client/login');
    await this.page.getByText('Registration successful. Please log in.', { exact: true }).waitFor();
  },
);

Then(
  'the registration form shows the {string} validation message',
  async function (this: ScenarioWorld, message: string) {
    assert.ok(this.page, 'Browser page is missing');
    await this.page.getByRole('heading', { name: 'Create an account' }).waitFor();
    await this.page.getByText(message, { exact: true }).waitFor();
  },
);

When(
  'I submit registration data with full name {string}, email {string}, username {string}, password {string} and confirmation {string}',
  async function (
    this: ScenarioWorld,
    fullName: string,
    email: string,
    username: string,
    password: string,
    confirmPassword: string,
  ) {
    await submitRegistration(this, registrationData({
      fullName,
      email,
      username,
      password,
      confirmPassword,
    }));
  },
);

When(
  'I submit registration data with full name {string}, email {string}, username {string}, password {string} and confirmation {string} and role {string}',
  async function (
    this: ScenarioWorld,
    fullName: string,
    email: string,
    username: string,
    password: string,
    confirmPassword: string,
    role: string,
  ) {
    await submitRegistration(this, registrationData({
      fullName,
      email,
      username,
      password,
      confirmPassword,
    }, role));
  },
);

When('I submit a plain-text registration request', async function (this: ScenarioWorld) {
  const api = await this.useApi();
  this.apiResponse = await api.post(registrationPath, {
    data: 'fullName=Test&email=test@example.test',
    headers: { 'Content-Type': 'text/plain' },
  });
  this.apiResponseBody = await this.apiResponse.json();
});

Then(
  'the registration API returns a created client account for username {string}',
  async function (this: ScenarioWorld, username: string) {
    assert.ok(this.apiResponse, 'Registration API response is missing');
    assert.equal(this.apiResponse.status(), 201);
    const body = responseBody(this);
    assert.equal(body.success, true);
    assert.equal(body.message, 'Registration successful. Please log in.');
    assert.equal('password' in body, false, 'Registration response must not expose a password');
    assert.equal('token' in body, false, 'Registration response must not include a login token');
    const data = record(body.data, 'Registration response data');
    assert.equal(data.username, uniqueFixtureValue(this, username, 'username'));
    assert.equal(data.role, 'CLIENT');
    assert.equal(data.status, 'ACTIVE');
    assert.notEqual(data.id, undefined, 'Registration response should include an account ID');
    assert.equal('password' in data, false, 'Registration response must not expose a password');
    assert.equal('token' in data, false, 'Registration response must not include a login token');
  },
);

Then(
  'the registration API returns status {int} with field {string} error {string}',
  async function (this: ScenarioWorld, status: number, field: string, message: string) {
    assert.ok(this.apiResponse, 'Registration API response is missing');
    assert.equal(this.apiResponse.status(), status);
    const body = responseBody(this);
    assert.equal(body.success, false);
    if (status === 400) {
      assert.equal(body.message, 'Validation failed');
    }
    const errors = record(body.errors, 'Registration validation errors');
    assert.equal(errors[field], message);
  },
);

Then(
  'the registration API returns status {int} with message {string}',
  async function (this: ScenarioWorld, status: number, message: string) {
    assert.ok(this.apiResponse, 'Registration API response is missing');
    assert.equal(this.apiResponse.status(), status);
    const body = responseBody(this);
    assert.equal(body.success, false);
    assert.equal(body.message, message);
  },
);
