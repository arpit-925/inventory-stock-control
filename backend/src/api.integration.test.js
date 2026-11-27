import test from 'node:test';
import assert from 'node:assert/strict';

const baseUrl = process.env.TEST_API_URL;
const managerEmail = process.env.TEST_API_MANAGER_EMAIL;
const managerPassword = process.env.TEST_API_MANAGER_PASSWORD;
const staffEmail = process.env.TEST_API_STAFF_EMAIL;
const staffPassword = process.env.TEST_API_STAFF_PASSWORD;

async function request(path, token, options = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
}

test('seeded API supports read workflows and enforces manager/staff roles and locations', {
  skip: !(baseUrl && managerEmail && managerPassword && staffEmail && staffPassword),
}, async () => {
  const managerLogin = await request('/auth/login', null, { method: 'POST', body: { email: managerEmail, password: managerPassword } });
  assert.equal(managerLogin.status, 200);
  const manager = await managerLogin.json();
  assert.equal(manager.user.role, 'manager');
  assert.equal(Object.hasOwn(manager.user, 'passwordHash'), false);

  const staffLogin = await request('/auth/login', null, { method: 'POST', body: { email: staffEmail, password: staffPassword } });
  assert.equal(staffLogin.status, 200);
  const staff = await staffLogin.json();
  assert.equal(staff.user.role, 'staff');

  const [dashboardResponse, inventoryResponse, categoriesResponse, managerLocationsResponse, alertsResponse, movementResponse, staffLocationsResponse] = await Promise.all([
    request('/dashboard', manager.token), request('/items?page=1&limit=5', manager.token), request('/categories', manager.token),
    request('/locations', manager.token), request('/alerts', manager.token), request('/movements?limit=5', manager.token),
    request('/locations', staff.token),
  ]);
  for (const response of [dashboardResponse, inventoryResponse, categoriesResponse, managerLocationsResponse, alertsResponse, movementResponse, staffLocationsResponse]) assert.equal(response.status, 200);
  const [dashboard, inventory, categories, managerLocations, alerts, movements, staffLocations] = await Promise.all([
    dashboardResponse.json(), inventoryResponse.json(), categoriesResponse.json(), managerLocationsResponse.json(), alertsResponse.json(), movementResponse.json(), staffLocationsResponse.json(),
  ]);
  assert.equal(dashboard.metrics.activeItems, 15);
  assert.equal(inventory.data.length, 5);
  assert.ok(inventory.pagination.total >= 15);
  assert.equal(categories.length, 5);
  assert.equal(managerLocations.length, 3);
  assert.ok(staffLocations.length < managerLocations.length);
  assert.ok(Array.isArray(alerts));
  assert.ok(Array.isArray(movements.data));

  const forbiddenCategory = await request('/categories', staff.token, { method: 'POST', body: { name: 'Unauthorized test' } });
  assert.equal(forbiddenCategory.status, 403);
  const forbiddenStaffList = await request('/staff', staff.token);
  assert.equal(forbiddenStaffList.status, 403);

  const assigned = new Set(staffLocations.map((location) => String(location._id)));
  const unassigned = managerLocations.find((location) => !assigned.has(String(location._id)));
  assert.ok(unassigned, 'seed data should include at least one unassigned location for this staff member');
  const unauthorizedReceipt = await request('/movements', staff.token, {
    method: 'POST',
    body: { type: 'receipt', item: inventory.data[0]._id, location: unassigned._id, quantity: 1 },
  });
  assert.equal(unauthorizedReceipt.status, 403);

  const invalidCredentials = await request('/auth/login', null, { method: 'POST', body: { email: managerEmail, password: 'not-the-password' } });
  assert.equal(invalidCredentials.status, 401);
});
