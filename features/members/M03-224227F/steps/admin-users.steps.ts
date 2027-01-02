import { Before, Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { APIResponse } from 'playwright';
import type { ScenarioWorld } from '../../../support/world';

interface User {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  registeredAt: string;
}

interface ApiResponseBody {
  success: boolean;
  message: string;
  data?: {
    token?: string;
    user?: User;
    content?: User[];
    page?: number;
    size?: number;
    totalElements?: number;
    totalPages?: number;
  };
}

type M03World = ScenarioWorld & {
  token?: string;
  usersResponse?: APIResponse;
  usersBody?: ApiResponseBody;
};

function getUsers(world: M03World): User[] {
  return world.usersBody?.data?.content ?? [];
}

function normalizeStatus(status: string): string {
  return status.toUpperCase();
}

async function login(
  world: M03World,
  username: string,
  password: string,
  endpoint: string
): Promise<string> {
  const api = await world.useApi();

  const response = await api.post(endpoint, {
    data: { username, password }
  });

  assert.equal(response.status(), 200, `${username} login failed`);

  const body = await response.json();

  assert.equal(body.success, true, `${username} login was unsuccessful`);
  assert.ok(body.data?.token, 'Login token was not returned');

  return body.data.token;
}

async function resetUserStatus(
  world: M03World,
  username: string,
  status: 'ACTIVE' | 'INACTIVE'
): Promise<void> {
  const api = await world.useApi();

  const response = await api.post('/api/admin/auth/login', {
    data: {
      username: process.env.ADMIN_USERNAME || 'admin',
      password: process.env.ADMIN_PASSWORD || 'Admin@123'
    }
  });

  assert.equal(response.status(), 200, 'Admin API login failed');

  const body = await response.json();
  const token = body.data?.token;

  assert.ok(token, 'Admin API token was not returned');

  const usersResponse = await api.get(
    `/api/admin/users?search=${encodeURIComponent(username)}&size=100`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  assert.equal(usersResponse.status(), 200);

  const usersBody = await usersResponse.json();
  const user = usersBody.data?.content?.find(
    (item: { username: string }) =>
      item.username.toLowerCase() === username.toLowerCase()
  );

  assert.ok(user, `Fixture user "${username}" was not found`);

  if (user.status?.toUpperCase() === status) {
    return;
  }

  const action = status === 'ACTIVE' ? 'activate' : 'deactivate';
  const statusResponse = await api.patch(
    `/api/admin/users/${user.id}/${action}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  assert.equal(
    statusResponse.status(),
    200,
    `Could not set ${username} to ${status}`
  );
}

Before({ tags: '@M03 and @api and not @API013' }, async function (this: M03World) {
  await resetUserStatus(this, 'nimal_01', 'ACTIVE');
  await resetUserStatus(this, 'kamal_02', 'INACTIVE');
  await resetUserStatus(this, 'sunil_03', 'ACTIVE');
});

async function findUser(
  world: M03World,
  username: string
): Promise<User> {
  const api = await world.useApi();

  assert.ok(world.token, 'Admin authentication token is missing');

  const response = await api.get(
    `/api/admin/users?search=${encodeURIComponent(username)}&size=100`,
    {
      headers: {
        Authorization: `Bearer ${world.token}`
      }
    }
  );

  assert.equal(response.status(), 200);

  const body = await response.json() as ApiResponseBody;
  const user = (body.data?.content ?? []).find(
    item => item.username.toLowerCase() === username.toLowerCase()
  );

  assert.ok(user, `User "${username}" was not found`);

  return user;
}

Given('I am authenticated as an admin', async function (this: M03World) {
  this.token = await login(
    this,
    process.env.ADMIN_USERNAME || 'admin',
    process.env.ADMIN_PASSWORD || 'Admin@123',
    '/api/admin/auth/login'
  );
});

Given('I am authenticated as a client', async function (this: M03World) {
  this.token = await login(
    this,
    process.env.CLIENT_USERNAME || 'user',
    process.env.CLIENT_PASSWORD || 'User@123',
    '/api/client/public/auth/login'
  );
});

When('I request the admin users list', async function (this: M03World) {
  const api = await this.useApi();

  assert.ok(this.token);

  this.usersResponse = await api.get('/api/admin/users', {
    headers: { Authorization: `Bearer ${this.token}` }
  });

  this.usersBody = await this.usersResponse.json() as ApiResponseBody;
});

When(
  'I request the admin users list without authentication',
  async function (this: M03World) {
    const api = await this.useApi();

    this.usersResponse = await api.get('/api/admin/users');
    this.usersBody = await this.usersResponse.json() as ApiResponseBody;
  }
);

When(
  'I search admin users with keyword {string}',
  async function (this: M03World, keyword: string) {
    const api = await this.useApi();

    assert.ok(this.token);

    this.usersResponse = await api.get(
      `/api/admin/users?search=${encodeURIComponent(keyword)}`,
      {
        headers: { Authorization: `Bearer ${this.token}` }
      }
    );

    this.usersBody = await this.usersResponse.json() as ApiResponseBody;
  }
);

When(
  'I filter admin users by status {string}',
  async function (this: M03World, status: string) {
    const api = await this.useApi();

    assert.ok(this.token);

    this.usersResponse = await api.get(
      `/api/admin/users?status=${encodeURIComponent(status)}`,
      {
        headers: { Authorization: `Bearer ${this.token}` }
      }
    );

    this.usersBody = await this.usersResponse.json() as ApiResponseBody;
  }
);

When(
  'I request the admin users list with page size {int}',
  async function (this: M03World, size: number) {
    const api = await this.useApi();

    assert.ok(this.token);

    this.usersResponse = await api.get(
      `/api/admin/users?size=${size}`,
      {
        headers: { Authorization: `Bearer ${this.token}` }
      }
    );

    this.usersBody = await this.usersResponse.json() as ApiResponseBody;
  }
);

async function changeUserStatus(
  world: M03World,
  username: string,
  action: 'activate' | 'deactivate'
): Promise<void> {
  const api = await world.useApi();

  assert.ok(world.token);

  const user = await findUser(world, username);

  world.usersResponse = await api.patch(
    `/api/admin/users/${user.id}/${action}`,
    {
      headers: {
        Authorization: `Bearer ${world.token}`
      }
    }
  );

  world.usersBody = await world.usersResponse.json() as ApiResponseBody;
}

When(
  'I deactivate the admin user {string}',
  async function (this: M03World, username: string) {
    await changeUserStatus(this, username, 'deactivate');
  }
);

When(
  'I activate the admin user {string}',
  async function (this: M03World, username: string) {
    await changeUserStatus(this, username, 'activate');
  }
);

When(
  'I deactivate the admin account',
  async function (this: M03World) {
    const api = await this.useApi();

    assert.ok(this.token);

    const adminId = process.env.ADMIN_USER_ID || '1';

    this.usersResponse = await api.patch(
      `/api/admin/users/${adminId}/deactivate`,
      {
        headers: {
          Authorization: `Bearer ${this.token}`
        }
      }
    );

    this.usersBody = await this.usersResponse.json() as ApiResponseBody;
  }
);

Then(
  'the response status should be {int}',
  function (this: M03World, expectedStatus: number) {
    assert.ok(this.usersResponse, 'No API response was received');

    assert.equal(
      this.usersResponse.status(),
      expectedStatus
    );
  }
);

Then(
  'the response should be successful',
  function (this: M03World) {
    assert.equal(this.usersBody?.success, true);
  }
);

Then(
  'the response should not be successful',
  function (this: M03World) {
    assert.equal(this.usersBody?.success, false);
  }
);

Then(
  'the response message should be {string}',
  function (this: M03World, expectedMessage: string) {
    assert.equal(this.usersBody?.message, expectedMessage);
  }
);

Then(
  'the response should contain {int} users',
  function (this: M03World, expectedCount: number) {
    assert.equal(getUsers(this).length, expectedCount);
  }
);

Then(
  'the users should be sorted by newest registration first',
  function (this: M03World) {
    const users = getUsers(this);

    for (let i = 0; i < users.length - 1; i++) {
      const current = new Date(users[i].registeredAt).getTime();
      const next = new Date(users[i + 1].registeredAt).getTime();

      assert.ok(
        current >= next,
        'Users are not sorted by newest registration first'
      );
    }
  }
);

Then(
  'the admin account should not be included',
  function (this: M03World) {
    const users = getUsers(this);

    assert.ok(
      users.every(user => user.role.toUpperCase() !== 'ADMIN'),
      'Admin account was included in the client list'
    );
  }
);

Then(
  'the search results should contain username {string}',
  function (this: M03World, username: string) {
    assert.ok(
      getUsers(this).some(
        user => user.username.toLowerCase() === username.toLowerCase()
      ),
      `Expected user "${username}" was not found`
    );
  }
);

Then(
  'all returned users should match the search keyword {string}',
  function (this: M03World, keyword: string) {
    const normalizedKeyword = keyword.toLowerCase();

    for (const user of getUsers(this)) {
      const matches =
        user.username.toLowerCase().includes(normalizedKeyword) ||
        user.email.toLowerCase().includes(normalizedKeyword);

      assert.ok(
        matches,
        `User "${user.username}" does not match "${keyword}" in username or email`
      );
    }
  }
);

Then(
  'the filtered results should contain username {string}',
  function (this: M03World, username: string) {
    assert.ok(
      getUsers(this).some(
        user => user.username.toLowerCase() === username.toLowerCase()
      ),
      `Expected user "${username}" was not found`
    );
  }
);

Then(
  'the filtered results should not contain username {string}',
  function (this: M03World, username: string) {
    assert.ok(
      getUsers(this).every(
        user => user.username.toLowerCase() !== username.toLowerCase()
      ),
      `User "${username}" should not be in the filtered results`
    );
  }
);

Then(
  'all returned users should have status {string}',
  function (this: M03World, expectedStatus: string) {
    for (const user of getUsers(this)) {
      assert.equal(
        normalizeStatus(user.status),
        normalizeStatus(expectedStatus),
        `User "${user.username}" has unexpected status`
      );
    }
  }
);

Then(
  'the user {string} should have status {string}',
  async function (this: M03World, username: string, expectedStatus: string) {
    const user = await findUser(this, username);

    assert.equal(
      normalizeStatus(user.status),
      normalizeStatus(expectedStatus),
      `User "${username}" does not have status "${expectedStatus}"`
    );
  }
);
