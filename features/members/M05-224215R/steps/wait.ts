import assert from 'node:assert/strict';

/** Reads a value again and again (up to 5 seconds) until it equals the expected value. */
export async function eventually(read: () => Promise<unknown>, expected: unknown, message = ''): Promise<void> {
  const end = Date.now() + 5000;
  let actual: unknown;
  do {
    actual = await read().catch(() => undefined);
    if (JSON.stringify(actual) === JSON.stringify(expected)) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  } while (Date.now() < end);
  assert.deepEqual(actual, expected, message);
}
