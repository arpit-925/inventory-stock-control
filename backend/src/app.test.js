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

test('CORS preflight allows configured origin and rejects unknown origin', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const allowedLocal = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:5173',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,authorization',
    },
  });
  assert.equal(allowedLocal.status, 204);
  assert.equal(allowedLocal.headers.get('access-control-allow-origin'), 'http://localhost:5173');

  const allowedProd = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://inventory-stock-control-nine.vercel.app',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,authorization',
    },
  });
  assert.equal(allowedProd.status, 204);
  assert.equal(allowedProd.headers.get('access-control-allow-origin'), 'https://inventory-stock-control-nine.vercel.app');

  const disallowed = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://untrusted.example.com',
      'Access-Control-Request-Method': 'POST',
    },
  });
  assert.equal(disallowed.headers.get('access-control-allow-origin'), null);
});

test('production item edit preflight allows PATCH and auth headers', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/items/0123456789abcdef01234567`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://inventory-stock-control-nine.vercel.app',
      'Access-Control-Request-Method': 'PATCH',
      'Access-Control-Request-Headers': 'authorization,content-type',
    },
  });

  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://inventory-stock-control-nine.vercel.app');
  assert.match(response.headers.get('access-control-allow-methods') || '', /PATCH/);
  assert.match(response.headers.get('access-control-allow-headers') || '', /authorization/i);
});
