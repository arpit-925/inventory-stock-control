import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Item from './Item.js';
import Movement from './Movement.js';
import StaffLocationAssignment from './StaffLocationAssignment.js';

const id = () => new mongoose.Types.ObjectId();

test('item schema stores reorder configuration but no stock balance', () => {
  const item = new Item({
    sku: 'sku-1', name: 'Example', unit: 'each', category: id(), createdBy: id(), reorderLevel: 3,
  });
  assert.equal(item.reorderLevel, 3);
  assert.equal(item.schema.path('onHand'), undefined);
});

test('adjustments require a reason and direction', async () => {
  const movement = new Movement({ item: id(), type: 'adjustment', quantity: 2, location: id(), recordedBy: id() });
  await assert.rejects(movement.validate(), (error) => Boolean(error.errors.reason));
});

test('transfers require two distinct locations', async () => {
  const location = id();
  const movement = new Movement({ item: id(), type: 'transfer', quantity: 2, sourceLocation: location, destinationLocation: location, recordedBy: id() });
  await assert.rejects(movement.validate(), (error) => Boolean(error.errors.destinationLocation));
});

test('staff assignment pair has a unique compound index', () => {
  const uniquePair = StaffLocationAssignment.schema.indexes().find(([keys, options]) => (
    keys.staff === 1 && keys.location === 1 && options.unique
  ));
  assert.ok(uniquePair);
});

test('movement event fields are immutable in the Mongoose schema', () => {
  for (const field of ['item', 'type', 'quantity', 'location', 'recordedBy']) {
    assert.equal(Movement.schema.path(field).options.immutable, true, `${field} must be immutable`);
  }
});
