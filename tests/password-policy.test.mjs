import test from 'node:test';
import assert from 'node:assert/strict';
import { hash, compare, getRounds } from 'bcryptjs';
import { PASSWORD_COST } from '../src/lib/password-policy.mjs';
test('learning profile uses salted low-cost hashes; wrong passwords fail and legacy hashes remain verifiable', async () => {
  const password = 'A synthetic learning-project password';
  const first = await hash(password, PASSWORD_COST);
  const second = await hash(password, PASSWORD_COST);
  assert.equal(getRounds(first), 4);
  assert.notEqual(first, second);
  assert.equal(await compare(password, first), true);
  assert.equal(await compare('incorrect', first), false);
  assert.equal(await compare(password, await hash(password, 12)), true);
});
