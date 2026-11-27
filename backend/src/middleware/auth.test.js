import test from 'node:test';
import assert from 'node:assert/strict';
import { requireRole } from './auth.js';

function responseMock() {
  return {
    code: 200, body: null,
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('manager-only middleware blocks staff on the server', () => {
  const res = responseMock();
  let continued = false;
  requireRole('manager')({ user: { role: 'staff' } }, res, () => { continued = true; });
  assert.equal(res.code, 403);
  assert.equal(continued, false);
});

test('manager-only middleware passes managers', () => {
  const res = responseMock();
  let continued = false;
  requireRole('manager')({ user: { role: 'manager' } }, res, () => { continued = true; });
  assert.equal(continued, true);
});
