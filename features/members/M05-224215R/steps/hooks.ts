import { After, setDefaultTimeout } from '@cucumber/cucumber';
import { adminCall, type M05World } from './world';

setDefaultTimeout(60_000);

// Delete only the records this scenario created (sales first, then plants, then categories).
After({ tags: '@M05' }, async function (this: M05World) {
  if (!this.created) return;
  const { sales, plants, categories } = this.created;
  for (const id of [...sales].reverse()) await adminCall(this, 'DELETE', '/api/admin/sales/' + id);
  for (const id of [...plants].reverse()) await adminCall(this, 'DELETE', '/api/admin/plants/' + id);
  for (const id of [...categories].reverse()) await adminCall(this, 'DELETE', '/api/admin/categories/' + id);
});

// M5_UI_029 deactivates the Client account, so switch it on again for the next tests.
After({ tags: '@data-reset-user' }, async function (this: M05World) {
  const users = await adminCall(this, 'GET', '/api/admin/users?size=100');
  const user = users.content.find((u: any) => u.username === process.env.M05_CLIENT_USERNAME);
  if (user && user.status !== 'ACTIVE') await adminCall(this, 'PATCH', `/api/admin/users/${user.id}/activate`);
});
