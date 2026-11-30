import test from 'node:test';
import assert from 'node:assert/strict';
import { hashCode, normalizeEmail, validEmail } from '../src/lib/email-code.ts';
test('email code normalization and keyed digests', async () => {
 assert.equal(normalizeEmail(' User@Example.com '),'user@example.com');
 assert.ok(validEmail('user@example.com'));assert.ok(!validEmail('bad-email'));
 const first=await hashCode('test-secret-A','123456');
 assert.equal(first,await hashCode('test-secret-A','123456'));
 assert.notEqual(first,await hashCode('test-secret-B','123456'));
 assert.notEqual(first,await hashCode('test-secret-A','654321'));
 assert.equal(first.length,64);assert.ok(!first.includes('123456'));
});
