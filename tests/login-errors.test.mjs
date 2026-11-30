import test from 'node:test';
import assert from 'node:assert/strict';
import { loginErrorCode } from '../src/lib/login-errors.ts';
test('login only reports credential failure for 401; origin, limits and server failures remain distinct', () => {
  for (const [status, expected] of [[401,'credentials'],[403,'origin'],[429,'limited'],[400,'invalid'],[422,'invalid'],[500,'unavailable'],[503,'unavailable'],[undefined,'unavailable']]) assert.equal(loginErrorCode(status), expected);
});
