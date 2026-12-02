import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { models, User, Category, Location, StaffLocationAssignment } from './models/index.js';

// The API reads its JWT key at module load. Give this isolated test server a
// throwaway key when the developer environment has not supplied one.
process.env.JWT_SECRET ||= randomBytes(48).toString('base64url');
const [{ default: app }, { connectDatabase }] = await Promise.all([
  import('./app.js'), import('./config/db.js'),
]);

const baseUri = process.env.TEST_MONGODB_URI;

test('workflow integration covers timeline, CSV, dashboard, permissions, and edge cases', { skip: !baseUri }, async (t) => {
  const databaseUri = new URL(baseUri);
  databaseUri.pathname = `/wf_${randomUUID().replaceAll('-', '')}`;
  assert.equal(await connectDatabase(databaseUri.toString()), true, 'test replica set must be reachable');
  await Promise.all(models.map((model) => model.createIndexes()));

  const server = app.listen(0);
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const api = `http://127.0.0.1:${server.address().port}/api`;
  const request = async (path, token, { method = 'GET', body } = {}) => {
    const response = await fetch(`${api}${path}`, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (response.status === 204) return { response, data: null };
    return { response, data: response.headers.get('content-type')?.includes('text/csv') ? await response.text() : await response.json() };
  };

  const managerPassword = 'Workflow-Manager-Password-2026!';
  const staffPassword = 'Workflow-Staff-Password-2026!';
  const manager = await User.create({ name: 'Workflow Manager', email: `${randomUUID()}@test.local`, passwordHash: await bcrypt.hash(managerPassword, 4), role: 'manager' });
  const staff = await User.create({ name: 'Workflow Staff', email: `${randomUUID()}@test.local`, passwordHash: await bcrypt.hash(staffPassword, 4), role: 'staff' });
  const [categoryA, categoryB] = await Category.create([
    { name: `Workflow-A-${randomUUID()}`, createdBy: manager._id },
    { name: `Workflow-B-${randomUUID()}`, createdBy: manager._id },
  ]);
  const [assignedLocation, destinationLocation, restrictedLocation] = await Location.create([
    { name: 'Workflow Assigned', code: `WA-${randomUUID().slice(0, 6)}`, createdBy: manager._id },
    { name: 'Workflow Destination', code: `WD-${randomUUID().slice(0, 6)}`, createdBy: manager._id },
    { name: 'Workflow Restricted', code: `WR-${randomUUID().slice(0, 6)}`, createdBy: manager._id },
  ]);
  await StaffLocationAssignment.create({ staff: staff._id, location: assignedLocation._id, assignedBy: manager._id });

  const login = async (email, password) => {
    const { response, data } = await request('/auth/login', null, { method: 'POST', body: { email, password } });
    assert.equal(response.status, 200);
    return data;
  };
  const managerSession = await login(manager.email, managerPassword);
  const staffSession = await login(staff.email, staffPassword);

  const initialSku = `WF-${randomUUID().slice(0, 8)}`;
  const createPayload = {
    sku: initialSku, name: 'Ledger Widget', description: 'Integration fixture', unit: 'each', category: String(categoryA._id), reorderLevel: 6,
  };
  const createItem = await request('/items', managerSession.token, { method: 'POST', body: createPayload });
  assert.equal(createItem.response.status, 201);
  assert.equal(createItem.data.sku, initialSku);
  assert.equal(createItem.data.description, 'Integration fixture');
  const itemId = createItem.data._id;
  assert.equal((await request('/items', staffSession.token, { method: 'POST', body: createPayload })).response.status, 403);
  assert.equal((await request(`/items/${itemId}`, staffSession.token, { method: 'PATCH', body: { name: 'Staff edit denied' } })).response.status, 403);
  assert.equal((await request('/items', managerSession.token, { method: 'POST', body: createPayload })).response.status, 409);
  assert.equal((await request('/items', managerSession.token, { method: 'POST', body: { ...createPayload, sku: `WF-${randomUUID().slice(0, 8)}`, category: '0123456789abcdef01234567' } })).response.status, 400);
  assert.equal((await request('/items', managerSession.token, { method: 'POST', body: { ...createPayload, sku: `WF-${randomUUID().slice(0, 8)}`, reorderLevel: -1 } })).response.status, 400);
  assert.equal((await request('/items/not-an-object-id', managerSession.token, { method: 'PATCH', body: { name: 'Invalid id' } })).response.status, 400);
  let detail = await request(`/items/${itemId}`, managerSession.token);
  assert.equal(detail.response.status, 200);
  assert.equal(detail.data.timeline.length, 1);
  assert.equal(detail.data.timeline[0].eventType, 'item_created');
  assert.equal(detail.data.timeline[0].performedBy.name, manager.name);

  const rename = 'Renamed Ledger Widget';
  const updatedSku = `WF-${randomUUID().slice(0, 8)}`;
  const update = await request(`/items/${itemId}`, managerSession.token, { method: 'PATCH', body: {
    sku: updatedSku, name: rename, description: '', unit: 'box', category: String(categoryB._id), reorderLevel: 7,
  } });
  assert.equal(update.response.status, 200);
  assert.equal(update.data.reorderLevel, 7);
  assert.equal(update.data.sku, updatedSku);
  assert.equal(update.data.description, '');
  assert.equal(update.data.unit, 'box');
  const note = await request(`/items/${itemId}/notes`, staffSession.token, { method: 'POST', body: { note: 'Count checked by staff.' } });
  assert.equal(note.response.status, 201);
  detail = await request(`/items/${itemId}`, managerSession.token);
  assert.equal(detail.data.item.sku, updatedSku);
  assert.equal(detail.data.item.name, rename);
  assert.equal(detail.data.item.description, '');
  assert.equal(detail.data.item.unit, 'box');
  assert.equal(String(detail.data.item.category._id), String(categoryB._id));
  assert.equal(detail.data.item.reorderLevel, 7);
  const nameEvent = detail.data.timeline.find((event) => event.field === 'name');
  const categoryEvent = detail.data.timeline.find((event) => event.field === 'category');
  const reorderEvent = detail.data.timeline.find((event) => event.field === 'reorderLevel');
  assert.deepEqual([nameEvent.oldValue, nameEvent.newValue], ['Ledger Widget', rename]);
  assert.deepEqual([categoryEvent.oldValue, categoryEvent.newValue], [categoryA.name, categoryB.name]);
  assert.deepEqual([reorderEvent.oldValue, reorderEvent.newValue], [6, 7]);
  assert.equal(nameEvent.performedBy.name, manager.name);
  assert.equal(detail.data.timeline.find((event) => event.eventType === 'note').note, 'Count checked by staff.');
  assert.equal((await request(`/items/${itemId}/timeline/${nameEvent._id}`, managerSession.token, { method: 'PATCH', body: { note: 'Tamper' } })).response.status, 404);
  assert.equal((await request(`/items/${itemId}/timeline/${nameEvent._id}`, managerSession.token, { method: 'DELETE' })).response.status, 404);
  assert.equal((await request(`/movements/${randomUUID().replaceAll('-', '').slice(0, 24)}`, managerSession.token, { method: 'DELETE' })).response.status, 404);

  const importCsv = [
    'sku,name,description,unit,category,reorderlevel',
    `WF-CSV-${randomUUID().slice(0, 6)},Valid CSV item,,each,${categoryB.name},0`,
  ];
  importCsv.push(importCsv[1]);
  importCsv.push(`WF-CSV-MISSING,,Missing name,,${categoryB.name},0`);
  importCsv.push(`WF-CSV-CAT,Unknown category,,each,No such category,0`);
  importCsv.push(`WF-CSV-QUANTITY,Bad reorder value,,each,${categoryB.name},not-a-number`);
  const csv = await request('/import-export/items', managerSession.token, { method: 'POST', body: { csv: importCsv.join('\n') } });
  assert.equal(csv.response.status, 200);
  assert.deepEqual([csv.data.total, csv.data.imported, csv.data.failed], [5, 1, 4]);
  assert.deepEqual(csv.data.report.map(({ row }) => row), [2, 3, 4, 5, 6]);
  assert.equal(csv.data.report[1].reason, 'SKU already exists');
  assert.match(csv.data.report[2].reason, /name:/i);
  assert.match(csv.data.report[3].reason, /Unknown category/);
  assert.match(csv.data.report[4].reason, /reorderlevel:/i);
  const csvItem = await (await request('/items?q=Valid%20CSV%20item', managerSession.token)).data;
  assert.equal(csvItem.pagination.total, 1);
  const importedItemId = String(csvItem.data[0]._id);

  const malformedCsv = await request('/import-export/items', managerSession.token, { method: 'POST', body: { csv: 'sku,name\nWF-BAD,"unfinished' } });
  assert.equal(malformedCsv.response.status, 400);

  for (const quantity of [0, -1]) {
    const invalid = await request('/movements', managerSession.token, { method: 'POST', body: { type: 'receipt', item: itemId, location: String(assignedLocation._id), quantity } });
    assert.equal(invalid.response.status, 400);
  }
  const invalidReason = await request('/movements', managerSession.token, { method: 'POST', body: {
    type: 'adjustment', item: itemId, location: String(assignedLocation._id), quantity: 1, adjustmentDirection: 'increase', reason: '   ',
  } });
  assert.equal(invalidReason.response.status, 400);
  const unauthorized = await request('/movements', staffSession.token, { method: 'POST', body: {
    type: 'receipt', item: itemId, location: String(restrictedLocation._id), quantity: 1,
  } });
  assert.equal(unauthorized.response.status, 403);

  const receipt = await request('/movements', managerSession.token, { method: 'POST', body: { type: 'receipt', item: itemId, location: String(assignedLocation._id), quantity: 10 } });
  assert.equal(receipt.response.status, 201);
  const transfer = await request('/movements', managerSession.token, { method: 'POST', body: {
    type: 'transfer', item: itemId, sourceLocation: String(assignedLocation._id), destinationLocation: String(destinationLocation._id), quantity: 4,
  } });
  assert.equal(transfer.response.status, 201);
  const issue = await request('/movements', managerSession.token, { method: 'POST', body: { type: 'issue', item: itemId, location: String(assignedLocation._id), quantity: 1 } });
  assert.equal(issue.response.status, 201);

  const managerAlerts = await request('/alerts', managerSession.token);
  const staffAlerts = await request('/alerts', staffSession.token);
  assert.equal(managerAlerts.response.status, 200);
  assert.equal(managerAlerts.data.length, 1);
  assert.equal(staffAlerts.data.length, 1, 'staff alert totals use total stock across all locations');
  assert.equal((await request('/alerts/count', managerSession.token)).data.count, 1);
  assert.equal((await request('/alerts/count', staffSession.token)).data.count, 1);
  assert.equal((await request(`/alerts/${importedItemId}/dismiss`, staffSession.token, { method: 'POST', body: {} })).response.status, 403);

  const dismiss = await request(`/alerts/${importedItemId}/dismiss`, managerSession.token, { method: 'POST', body: {} });
  assert.equal(dismiss.response.status, 200);
  assert.equal((await request('/alerts/count', managerSession.token)).data.count, 0);
  assert.equal((await request('/movements', managerSession.token, { method: 'POST', body: { type: 'receipt', item: importedItemId, location: String(assignedLocation._id), quantity: 1 } })).response.status, 201);
  assert.equal((await request('/alerts', managerSession.token)).data.some(({ _id }) => String(_id) === importedItemId), false);
  assert.equal((await request('/movements', managerSession.token, { method: 'POST', body: { type: 'issue', item: importedItemId, location: String(assignedLocation._id), quantity: 1 } })).response.status, 201);
  const reopenedAlerts = await request('/alerts', managerSession.token);
  assert.equal(reopenedAlerts.data.find(({ _id }) => String(_id) === importedItemId)?.isDismissed, false);

  const dashboard = await request('/dashboard', managerSession.token);
  const staffDashboard = await request('/dashboard', staffSession.token);
  assert.equal(dashboard.response.status, 200);
  assert.equal(dashboard.data.metrics.activeItems, 2);
  assert.equal(dashboard.data.metrics.lowStock, 1);
  assert.equal(dashboard.data.metrics.movementsToday, 5);
  assert.equal(dashboard.data.metrics.distinctItemsMovedThisWeek, 2);
  assert.equal(staffDashboard.data.metrics.lowStock, 1, 'staff dashboard low-stock count uses total stock across all locations');
  assert.equal(dashboard.data.filters.weeks, 8);
  assert.ok(dashboard.data.lowStockItems.some(({ _id }) => String(_id) === importedItemId));
  assert.ok(dashboard.data.recentMovements.length >= 5);
  assert.ok(dashboard.data.recentActivity.some(({ item: activityItem }) => String(activityItem._id) === itemId));
  assert.equal(dashboard.data.categoryStock.find(({ category }) => category === categoryB.name).onHand, 9);
  assert.equal(dashboard.data.locationStock.find(({ code }) => code === assignedLocation.code).onHand, 5);
  assert.equal(dashboard.data.locationStock.find(({ code }) => code === destinationLocation.code).onHand, 4);
  const currentMonday = new Date();
  currentMonday.setUTCHours(0, 0, 0, 0);
  currentMonday.setUTCDate(currentMonday.getUTCDate() - ((currentMonday.getUTCDay() + 6) % 7));
  const currentWeek = dashboard.data.movementWeeks.find(({ week }) => week === currentMonday.toISOString().slice(0, 10));
  assert.deepEqual({ receipts: currentWeek.receipts, issues: currentWeek.issues }, { receipts: 11, issues: 2 });
  const destinationDashboard = await request(`/dashboard?weeks=4&location=${destinationLocation._id}`, managerSession.token);
  assert.equal(destinationDashboard.data.movementWeeks.length, 4);
  assert.equal(destinationDashboard.data.locationStock.length, 1);
  assert.equal(destinationDashboard.data.locationStock[0].code, destinationLocation.code);
  assert.equal((await request(`/dashboard?location=${restrictedLocation._id}`, staffSession.token)).response.status, 403);

  const managerCsv = await request('/import-export/stock.csv', managerSession.token);
  assert.equal(managerCsv.response.status, 200);
  assert.match(managerCsv.response.headers.get('content-type'), /text\/csv/);
  assert.match(managerCsv.data, new RegExp(restrictedLocation.code));
  const staffCsv = await request('/import-export/stock.csv', staffSession.token);
  assert.equal(staffCsv.response.status, 200);
  assert.doesNotMatch(staffCsv.data, new RegExp(restrictedLocation.code));

  const inactiveEmail = `${randomUUID()}@test.local`;
  const createdStaff = await request('/staff', managerSession.token, { method: 'POST', body: { name: 'Soon Inactive', email: inactiveEmail, password: 'Inactive-Staff-Password-2026!' } });
  assert.equal(createdStaff.response.status, 201);
  const inactiveSession = await login(inactiveEmail, 'Inactive-Staff-Password-2026!');
  assert.equal((await request(`/staff/${createdStaff.data.id}/status`, managerSession.token, { method: 'PATCH', body: { isActive: false } })).response.status, 200);
  assert.equal((await request('/items', inactiveSession.token)).response.status, 401);
  assert.equal((await request('/auth/login', null, { method: 'POST', body: { email: inactiveEmail, password: 'Inactive-Staff-Password-2026!' } })).response.status, 401);

  assert.equal((await request(`/items/${itemId}/archive`, managerSession.token, { method: 'POST', body: {} })).response.status, 200);
  const archivedMovement = await request('/movements', managerSession.token, { method: 'POST', body: { type: 'receipt', item: itemId, location: String(assignedLocation._id), quantity: 1 } });
  assert.equal(archivedMovement.response.status, 409);
  assert.equal((await request(`/items/${itemId}/restore`, managerSession.token, { method: 'POST', body: {} })).response.status, 200);

  // Fix 2 regression: location filter excludes items with 0 stock at that location
  assert.equal((await request('/movements', managerSession.token, { method: 'POST', body: { type: 'issue', item: itemId, location: String(destinationLocation._id), quantity: 4 } })).response.status, 201);
  const atDest = await request(`/items?location=${destinationLocation._id}`, managerSession.token);
  assert.equal(atDest.data.data.some(({ _id }) => String(_id) === itemId), false);
  const atAssigned = await request(`/items?location=${assignedLocation._id}`, managerSession.token);
  assert.equal(atAssigned.data.data.some(({ _id }) => String(_id) === itemId), true);

  // Fix 3 regression: CSV header validation, empty/header-only, case-insensitive category, and receipt partial import
  assert.equal((await request('/import-export/items', managerSession.token, { method: 'POST', body: { csv: '  ' } })).response.status, 400);
  assert.equal((await request('/import-export/items', managerSession.token, { method: 'POST', body: { csv: 'sku,name,unit,category,reorderLevel\n' } })).response.status, 400);
  const missingHeadersRes = await request('/import-export/receipts', managerSession.token, { method: 'POST', body: { csv: 'sku,quantity\nA-1,5' } });
  assert.equal(missingHeadersRes.response.status, 400);
  assert.deepEqual(missingHeadersRes.data.missingHeaders, ['locationcode']);

  const caseCatSku = `WF-CASE-${randomUUID().slice(0, 6)}`;
  const caseCatImport = await request('/import-export/items', managerSession.token, {
    method: 'POST',
    body: { csv: `sku,name,unit,category,reorder_level\n${caseCatSku},Case Cat Item,each,${categoryB.name.toLowerCase()},2` },
  });
  assert.equal(caseCatImport.response.status, 200);
  assert.equal(caseCatImport.data.imported, 1);

  const receiptCsv = await request('/import-export/receipts', managerSession.token, {
    method: 'POST',
    body: { csv: `sku,locationCode,quantity\n${caseCatSku},${assignedLocation.code},3\nNO-SUCH-SKU,${assignedLocation.code},2` },
  });
  assert.equal(receiptCsv.response.status, 200);
  assert.deepEqual([receiptCsv.data.total, receiptCsv.data.imported, receiptCsv.data.failed], [2, 1, 1]);

  // Fix 4 regression: raising reorderLevel above current stock re-arms a dismissed alert
  const caseItem = (await request(`/items?q=${encodeURIComponent(caseCatSku)}`, managerSession.token)).data.data[0];
  assert.equal((await request(`/items/${caseItem._id}`, managerSession.token, { method: 'PATCH', body: { reorderLevel: 5 } })).response.status, 200);
  assert.equal((await request(`/alerts/${caseItem._id}/dismiss`, managerSession.token, { method: 'POST', body: {} })).response.status, 200);
  assert.equal((await request('/alerts', managerSession.token)).data.find(({ _id }) => String(_id) === String(caseItem._id))?.isDismissed, true);
  assert.equal((await request(`/items/${caseItem._id}`, managerSession.token, { method: 'PATCH', body: { reorderLevel: 10 } })).response.status, 200);
  assert.equal((await request('/alerts', managerSession.token)).data.find(({ _id }) => String(_id) === String(caseItem._id))?.isDismissed, false);
});
