import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { models, User } from './models/index.js';
import { authRateLimiter, clearRateLimitsForTesting } from './middleware/rateLimit.js';

process.env.JWT_SECRET ||= randomBytes(48).toString('base64url');
const [{ default: app }, { connectDatabase }] = await Promise.all([
  import('./app.js'), import('./config/db.js'),
]);

// Database-backed tests require an explicitly isolated test database. Never
// run auth fixtures against the application's normal MONGODB_URI by default.
const baseUri = process.env.TEST_MONGODB_URI;

test('rate limiter blocks requests when threshold is exceeded with test header', () => {
  clearRateLimitsForTesting();
  const req = {
    ip: '192.168.1.100',
    headers: { 'x-test-rate-limit': 'true' },
    socket: { remoteAddress: '192.168.1.100' },
  };
  let lastStatus = null;
  let lastBody = null;
  const res = {
    setHeader() {},
    status(code) {
      lastStatus = code;
      return {
        json(body) {
          lastBody = body;
        },
      };
    },
  };

  for (let i = 0; i < 30; i += 1) {
    let nextCalled = false;
    authRateLimiter(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, true, `Request ${i + 1} should be allowed`);
  }

  let blockedCalled = false;
  authRateLimiter(req, res, () => { blockedCalled = true; });
  assert.equal(blockedCalled, false, '31st request should be blocked');
  assert.equal(lastStatus, 429);
  assert.match(lastBody.message, /Too many authentication attempts/);
  clearRateLimitsForTesting();
});

test('initial manager registration, duplicate protection, and setup-status workflow', { skip: !baseUri }, async (t) => {
  const testDbUri = new URL(baseUri);
  testDbUri.pathname = `/auth_${randomUUID().replaceAll('-', '')}`;
  assert.equal(await connectDatabase(testDbUri.toString()), true, 'test db must be reachable');
  await Promise.all(models.map((model) => model.createIndexes()));

  const server = app.listen(0);
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  const api = `http://127.0.0.1:${server.address().port}/api`;
  const post = async (path, body) => {
    const res = await fetch(`${api}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { status: res.status, data: await res.json() };
  };
  const get = async (path, token) => {
    const res = await fetch(`${api}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return { status: res.status, data: await res.json() };
  };

  // 1. Initial setup status: empty database
  const status1 = await get('/auth/setup-status');
  assert.equal(status1.status, 200);
  assert.equal(status1.data.isInitialized, false);
  assert.equal(status1.data.hasManager, false);

  // 2. Registration validation: password too short (< 12 chars)
  const shortPass = await post('/auth/register', {
    name: 'First Manager',
    email: 'manager@test.local',
    password: 'short',
  });
  assert.equal(shortPass.status, 400);

  // 3. Successful first manager registration
  const firstReg = await post('/auth/register', {
    name: 'First Manager',
    email: 'manager@test.local',
    password: 'SecureManagerPassword-2026!',
  });
  assert.equal(firstReg.status, 201);
  assert.ok(firstReg.data.token, 'Should return JWT token');
  assert.equal(firstReg.data.user.role, 'manager');
  assert.equal(firstReg.data.user.email, 'manager@test.local');
  assert.equal(firstReg.data.isInitialManager, true);

  // 4. Setup status is now initialized
  const status2 = await get('/auth/setup-status');
  assert.equal(status2.status, 200);
  assert.equal(status2.data.isInitialized, true);
  assert.equal(status2.data.hasManager, true);

  // 5. Attempted second public manager registration must be rejected with 403
  const secondReg = await post('/auth/register', {
    name: 'Intruder Manager',
    email: 'intruder@test.local',
    password: 'AnotherSecurePassword-2026!',
  });
  assert.equal(secondReg.status, 403);
  assert.match(secondReg.data.message, /already been initialized/i);

  // 6. Attempted duplicate email registration must also be rejected
  const dupReg = await post('/auth/register', {
    name: 'Duplicate Email',
    email: 'manager@test.local',
    password: 'SecureManagerPassword-2026!',
  });
  assert.equal(dupReg.status, 403);

  // 7. Login with newly registered manager
  const validLogin = await post('/auth/login', {
    email: 'manager@test.local',
    password: 'SecureManagerPassword-2026!',
  });
  assert.equal(validLogin.status, 200);
  assert.ok(validLogin.data.token);
  assert.equal(validLogin.data.user.email, 'manager@test.local');

  // 8. Login with invalid password fails with 401
  const invalidLogin = await post('/auth/login', {
    email: 'manager@test.local',
    password: 'WrongPassword-2026!',
  });
  assert.equal(invalidLogin.status, 401);

  // 9. Inactive account fails to login
  await User.updateOne({ email: 'manager@test.local' }, { isActive: false });
  const inactiveLogin = await post('/auth/login', {
    email: 'manager@test.local',
    password: 'SecureManagerPassword-2026!',
  });
  assert.equal(inactiveLogin.status, 401);

  // 10. Authenticated /me endpoint fails for deactivated account
  const meRes = await get('/auth/me', validLogin.data.token);
  assert.equal(meRes.status, 401);
});
