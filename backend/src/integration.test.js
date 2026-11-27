import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { models, User, Category, Location, Item, Movement, AlertState } from './models/index.js';
import { recordMovement, getLocationQuantity } from './services/inventory.js';

const baseUri = process.env.TEST_MONGODB_URI;

test('ledger transactions prevent negative stock and preserve atomic transfers', { skip: !baseUri }, async (t) => {
  const uri = new URL(baseUri);
  uri.pathname = `/stockroom_integration_${randomUUID().replaceAll('-', '')}`;
  await mongoose.connect(uri.toString(), { serverSelectionTimeoutMS: 5000 });
  t.after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await Promise.all(models.map((model) => model.createIndexes()));

  const actor = await User.create({ name: 'Integration Manager', email: `${randomUUID()}@test.local`, passwordHash: await bcrypt.hash('Integration-Only-Password-2026!', 4), role: 'manager' });
  const category = await Category.create({ name: `Integration ${randomUUID()}`, createdBy: actor._id });
  const [source, destination] = await Location.create([
    { name: 'Integration Source', code: `SRC-${randomUUID().slice(0, 8)}`, createdBy: actor._id },
    { name: 'Integration Destination', code: `DST-${randomUUID().slice(0, 8)}`, createdBy: actor._id },
  ]);
  const concurrencyItem = await Item.create({ sku: `CON-${randomUUID().slice(0, 8)}`, name: 'Concurrent issue test', unit: 'each', category: category._id, reorderLevel: 8, createdBy: actor._id });

  await recordMovement({ type: 'receipt', item: concurrencyItem.id, quantity: 1, location: source.id }, actor._id);
  const competingIssues = await Promise.allSettled([
    recordMovement({ type: 'issue', item: concurrencyItem.id, quantity: 1, location: source.id }, actor._id),
    recordMovement({ type: 'issue', item: concurrencyItem.id, quantity: 1, location: source.id }, actor._id),
  ]);
  assert.equal(competingIssues.filter(({ status }) => status === 'fulfilled').length, 1);
  const rejectedIssue = competingIssues.find(({ status }) => status === 'rejected');
  assert.equal(rejectedIssue.reason.status, 409);
  assert.equal(await getLocationQuantity(concurrencyItem.id, source.id), 0);
  assert.equal(await Movement.countDocuments({ item: concurrencyItem._id }), 2);

  const transferItem = await Item.create({ sku: `TRF-${randomUUID().slice(0, 8)}`, name: 'Atomic transfer test', unit: 'each', category: category._id, reorderLevel: 8, createdBy: actor._id });
  await recordMovement({ type: 'receipt', item: transferItem.id, quantity: 10, location: source.id }, actor._id);
  await recordMovement({ type: 'transfer', item: transferItem.id, quantity: 4, sourceLocation: source.id, destinationLocation: destination.id }, actor._id);
  assert.equal(await getLocationQuantity(transferItem.id, source.id), 6);
  assert.equal(await getLocationQuantity(transferItem.id, destination.id), 4);

  const concurrentTransferItem = await Item.create({ sku: `CTX-${randomUUID().slice(0, 8)}`, name: 'Concurrent transfer test', unit: 'each', category: category._id, reorderLevel: 0, createdBy: actor._id });
  await recordMovement({ type: 'receipt', item: concurrentTransferItem.id, quantity: 10, location: source.id }, actor._id);
  const competingTransfers = await Promise.allSettled([
    recordMovement({ type: 'transfer', item: concurrentTransferItem.id, quantity: 7, sourceLocation: source.id, destinationLocation: destination.id }, actor._id),
    recordMovement({ type: 'transfer', item: concurrentTransferItem.id, quantity: 7, sourceLocation: source.id, destinationLocation: destination.id }, actor._id),
  ]);
  assert.equal(competingTransfers.filter(({ status }) => status === 'fulfilled').length, 1);
  assert.equal(competingTransfers.find(({ status }) => status === 'rejected').reason.status, 409);
  assert.equal(await getLocationQuantity(concurrentTransferItem.id, source.id), 3);
  assert.equal(await getLocationQuantity(concurrentTransferItem.id, destination.id), 7);

  await AlertState.updateOne({ item: transferItem._id }, { $set: { isDismissed: true, dismissedBy: actor._id, dismissedAt: new Date() } });
  await recordMovement({ type: 'receipt', item: transferItem.id, quantity: 3, location: destination.id }, actor._id);
  assert.equal((await AlertState.findOne({ item: transferItem._id })).isDismissed, false);
  await recordMovement({ type: 'issue', item: transferItem.id, quantity: 5, location: source.id }, actor._id);
  assert.equal(await getLocationQuantity(transferItem.id, source.id), 1);
  assert.equal(await getLocationQuantity(transferItem.id, destination.id), 7);
  assert.equal((await AlertState.findOne({ item: transferItem._id })).isDismissed, false);

  await assert.rejects(
    recordMovement({ type: 'issue', item: transferItem.id, quantity: 2, location: source.id }, actor._id),
    (error) => error.status === 409,
  );
  assert.equal(await getLocationQuantity(transferItem.id, source.id), 1);
});
