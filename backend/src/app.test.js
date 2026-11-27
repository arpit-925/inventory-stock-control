import test from 'node:test';
import assert from 'node:assert/strict';
import app from './app.js';

test('health reports server availability and database readiness separately', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
  const body = await response.json();

  assert.equal(response.status, 503);
  assert.deepEqual(body, {
    status: 'degraded',
    server: 'available',
    service: 'inventory-api',
    database: 'disconnected',
  });
});

test('database-dependent APIs are gated while the database is disconnected', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/me`);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { message: 'Database is not ready' });
});
