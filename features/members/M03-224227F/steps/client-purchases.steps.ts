import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { APIResponse } from 'playwright';
import type { ScenarioWorld } from '../../../support/world';

interface Purchase {
  id: number;
  plantId: number;
  plantName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  purchaseDate: string;
  username?: string;
  clientUsername?: string;
}

interface PurchaseResponseBody {
  success: boolean;
  message: string;
  data?: {
    content?: Purchase[];
    page?: number;
    size?: number;
    totalElements?: number;
    totalPages?: number;
  };
}

type PurchaseWorld = ScenarioWorld & {
  token?: string;
  adminToken?: string;
  clientToken?: string;
  purchaseResponse?: APIResponse;
  purchaseBody?: PurchaseResponseBody;
};

async function loginClient(
  world: PurchaseWorld,
  username: string
): Promise<string> {
  const api = await world.useApi();

  const password =
    username === 'nimal_01'
      ? process.env.NIMAL_PASSWORD
      : process.env.KAMAL_PASSWORD;

  assert.ok(
    password,
    `Set the password for ${username} in your .env file`
  );

  const response = await api.post('/api/client/public/auth/login', {
    data: { username, password }
  });

  assert.equal(response.status(), 200, `${username} login failed`);

  const body = await response.json();

  assert.equal(body.success, true);
  assert.ok(body.data?.token, 'Client token was not returned');

  return body.data.token;
}

function getPurchases(world: PurchaseWorld): Purchase[] {
  return world.purchaseBody?.data?.content ?? [];
}

Given(
  'I am authenticated as client {string}',
  async function (this: PurchaseWorld, username: string) {
    this.clientToken = await loginClient(this, username);
    this.token = this.clientToken;
  }
);

When(
  'I request purchases using the previous client token',
  async function (this: PurchaseWorld) {
    const api = await this.useApi();

    assert.ok(this.clientToken, 'Previous client token is missing');

    this.purchaseResponse = await api.get('/api/client/purchases', {
      headers: {
        Authorization: `Bearer ${this.clientToken}`
      }
    });

    this.purchaseBody =
      await this.purchaseResponse.json() as PurchaseResponseBody;
  }
);

When(
  'I request my purchases',
  async function (this: PurchaseWorld) {
    const api = await this.useApi();

    assert.ok(this.clientToken, 'Client token is missing');

    this.purchaseResponse = await api.get('/api/client/purchases', {
      headers: {
        Authorization: `Bearer ${this.clientToken}`
      }
    });

    this.purchaseBody =
      await this.purchaseResponse.json() as PurchaseResponseBody;
  }
);

When(
  'I request purchases without authentication',
  async function (this: PurchaseWorld) {
    const api = await this.useApi();

    this.purchaseResponse = await api.get('/api/client/purchases');

    this.purchaseBody =
      await this.purchaseResponse.json() as PurchaseResponseBody;
  }
);

When(
  'I request my purchases sorted by {string}',
  async function (this: PurchaseWorld, sortBy: string) {
    const api = await this.useApi();

    assert.ok(this.clientToken);

    this.purchaseResponse = await api.get(
      `/api/client/purchases?sortBy=${encodeURIComponent(sortBy)}`,
      {
        headers: {
          Authorization: `Bearer ${this.clientToken}`
        }
      }
    );

    this.purchaseBody =
      await this.purchaseResponse.json() as PurchaseResponseBody;
  }
);

When(
  'I request my purchases with page {int} and size {int}',
  
  async function (this: PurchaseWorld, page: number, size: number) {
    const api = await this.useApi();

    assert.ok(this.clientToken);

    this.purchaseResponse = await api.get(
      `/api/client/purchases?page=${page}&size=${size}`,
      {
        headers: {
          Authorization: `Bearer ${this.clientToken}`
        }
      }
    );

    this.purchaseBody =
      await this.purchaseResponse.json() as PurchaseResponseBody;
  }
);

Then(
  'the purchase response status should be {int}',
  function (this: PurchaseWorld, expectedStatus: number) {
    assert.ok(this.purchaseResponse, 'No purchase API response received');

    assert.equal(
      this.purchaseResponse.status(),
      expectedStatus
    );
  }
);

Then(
  'the purchase response should be successful',
  function (this: PurchaseWorld) {
    assert.equal(this.purchaseBody?.success, true);
  }
);

Then(
  'the purchase response should not be successful',
  function (this: PurchaseWorld) {
    assert.equal(this.purchaseBody?.success, false);
  }
);

Then(
  'the purchase response message should be {string}',
  function (this: PurchaseWorld, expectedMessage: string) {
    assert.equal(this.purchaseBody?.message, expectedMessage);
  }
);

Then(
  'the purchase response message should start with {string}',
  function (this: PurchaseWorld, expectedMessage: string) {
    assert.ok(
      this.purchaseBody?.message?.startsWith(expectedMessage),
      `Expected message to start with "${expectedMessage}", received "${this.purchaseBody?.message}"`
    );
  }
);

Then(
  'I should receive exactly {int} purchases',
  function (this: PurchaseWorld, expectedCount: number) {
    assert.equal(getPurchases(this).length, expectedCount);

    assert.equal(
      this.purchaseBody?.data?.totalElements,
      expectedCount,
      'Unexpected totalElements value'
    );
  }
);

Then(
  'every purchase should contain all required fields',
  function (this: PurchaseWorld) {
    const requiredFields = [
      'id',
      'plantId',
      'plantName',
      'quantity',
      'unitPrice',
      'totalPrice',
      'purchaseDate'
    ];

    for (const purchase of getPurchases(this)) {
      for (const field of requiredFields) {
        assert.ok(
          Object.prototype.hasOwnProperty.call(purchase, field),
          `Purchase ${purchase.id} is missing "${field}"`
        );

        assert.notEqual(
          purchase[field as keyof Purchase],
          null,
          `Purchase ${purchase.id} has a null "${field}"`
        );
      }
    }
  }
);

Then(
  'all purchases should belong to the authenticated client',
  function (this: PurchaseWorld) {
    for (const purchase of getPurchases(this)) {
      const owner = purchase.username ?? purchase.clientUsername;

      if (owner !== undefined) {
        assert.equal(
          owner,
          'nimal_01',
          `Purchase ${purchase.id} belongs to another client`
        );
      }
    }
  }
);

Then(
  'purchases should be sorted by newest purchase date first',
  function (this: PurchaseWorld) {
    const purchases = getPurchases(this);

    for (let i = 0; i < purchases.length - 1; i++) {
      const current = new Date(purchases[i].purchaseDate).getTime();
      const next = new Date(purchases[i + 1].purchaseDate).getTime();

      assert.ok(
        current >= next,
        'Purchases are not sorted by newest purchase date first'
      );
    }
  }
);

Then('the purchase list should be empty', function () {
    const content = this.purchaseBody?.data?.content;

    assert.ok(
        Array.isArray(content),
        'Purchase content should be an array'
    );

    assert.strictEqual(
        content.length,
        0,
        'Purchase list should be empty for the requested page'
    );
});