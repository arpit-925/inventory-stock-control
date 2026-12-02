import mongoose from 'mongoose';
import Item from '../models/Item.js';
import Location from '../models/Location.js';
import Movement from '../models/Movement.js';
import InventoryGuard from '../models/InventoryGuard.js';
import AlertState from '../models/AlertState.js';

export const ledgerStockLookup = {
  $lookup: {
    from: 'movements',
    let: { itemId: '$_id' },
    pipeline: [
      { $match: { $expr: { $eq: ['$item', '$$itemId'] } } },
      { $project: { entries: { $switch: { branches: [
        { case: { $eq: ['$type', 'receipt'] }, then: [{ location: '$location', delta: '$quantity' }] },
        { case: { $eq: ['$type', 'issue'] }, then: [{ location: '$location', delta: { $multiply: ['$quantity', -1] } }] },
        { case: { $eq: ['$type', 'adjustment'] }, then: [{ location: '$location', delta: { $multiply: ['$quantity', { $cond: [{ $eq: ['$adjustmentDirection', 'increase'] }, 1, -1] }] } }] },
        { case: { $eq: ['$type', 'transfer'] }, then: [
          { location: '$sourceLocation', delta: { $multiply: ['$quantity', -1] } },
          { location: '$destinationLocation', delta: '$quantity' },
        ] },
      ], default: [] } } } },
      { $unwind: '$entries' },
      { $group: { _id: '$entries.location', quantity: { $sum: '$entries.delta' } } },
      { $group: { _id: null, total: { $sum: '$quantity' }, locations: { $push: { location: '$_id', quantity: '$quantity' } } } },
    ],
    as: 'ledgerStock',
  },
};

export function ledgerStockFields() {
  return { $set: {
    onHand: { $ifNull: [{ $arrayElemAt: ['$ledgerStock.total', 0] }, 0] },
    stockByLocation: { $ifNull: [{ $arrayElemAt: ['$ledgerStock.locations', 0] }, []] },
  } };
}

export async function getItemTotalQuantity(itemId, session) {
  const aggregation = Item.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(String(itemId)) } }, ledgerStockLookup, ledgerStockFields(),
    { $project: { onHand: 1 } },
  ]);
  if (session) aggregation.session(session);
  const [result] = await aggregation;
  return result?.onHand || 0;
}

export async function ensureInventoryGuard(itemId) {
  try {
    await InventoryGuard.updateOne({ item: itemId }, { $setOnInsert: { item: itemId, version: 0 } }, { upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
}

export async function lockInventoryItem(itemId, session) {
  await InventoryGuard.updateOne({ item: itemId }, { $inc: { version: 1 } }, { session });
}

export async function updateAlertCycle(item, session, { forceReopen = false } = {}) {
  const onHand = await getItemTotalQuantity(item._id, session);
  if (onHand > item.reorderLevel) {
    await AlertState.updateOne(
      { item: item._id },
      { $set: { isDismissed: false, dismissedBy: null, dismissedAt: null, lastAboveReorderAt: new Date() }, $setOnInsert: { item: item._id } },
      { upsert: true, session },
    );
  } else if (forceReopen) {
    await AlertState.updateOne(
      { item: item._id },
      { $set: { isDismissed: false, dismissedBy: null, dismissedAt: null }, $setOnInsert: { item: item._id } },
      { upsert: true, session },
    );
  } else {
    await AlertState.updateOne({ item: item._id }, { $setOnInsert: { item: item._id, isDismissed: false } }, { upsert: true, session });
  }
}

export async function getLocationQuantity(itemId, locationId, session) {
  const item = new mongoose.Types.ObjectId(String(itemId));
  const location = new mongoose.Types.ObjectId(String(locationId));
  const sameLocation = (field) => ({ $eq: [field, location] });
  const branch = (type, locationField, sign = 1, direction) => ({
    case: {
      $and: [
        { $eq: ['$type', type] },
        sameLocation(locationField),
        ...(direction ? [{ $eq: ['$adjustmentDirection', direction] }] : []),
      ],
    },
    then: sign === 1 ? '$quantity' : { $multiply: ['$quantity', sign] },
  });
  const aggregation = Movement.aggregate([
    { $match: { item } },
    {
      $group: {
        _id: null,
        quantity: {
          $sum: {
            $switch: {
              branches: [
                branch('receipt', '$location'),
                branch('issue', '$location', -1),
                branch('adjustment', '$location', 1, 'increase'),
                branch('adjustment', '$location', -1, 'decrease'),
                branch('transfer', '$sourceLocation', -1),
                branch('transfer', '$destinationLocation'),
              ],
              default: 0,
            },
          },
        },
      },
    },
  ]);
  if (session) aggregation.session(session);
  const [result] = await aggregation;
  return result?.quantity || 0;
}

export async function recordMovement(input, actorId) {
  const item = await Item.findById(input.item);
  if (!item) throw Object.assign(new Error('Item not found'), { status: 404 });
  if (item.isArchived) throw Object.assign(new Error('Archived items cannot receive movements'), { status: 409 });

  const locationIds = input.type === 'transfer'
    ? [input.sourceLocation, input.destinationLocation]
    : [input.location];
  const locations = await Location.find({ _id: { $in: locationIds }, isActive: true }).select('_id');
  if (locations.length !== new Set(locationIds.map(String)).size) {
    throw Object.assign(new Error('One or more locations are missing or inactive'), { status: 400 });
  }

  // Ensure the unique guard exists before opening the transaction. Incrementing
  // it in the transaction makes concurrent writers for this item conflict.
  await ensureInventoryGuard(item._id);
  const session = await mongoose.startSession();
  let created;
  try {
    await session.withTransaction(async () => {
      await lockInventoryItem(item._id, session);
      const currentItem = await Item.findOne({ _id: item._id, isArchived: false }).session(session);
      if (!currentItem) throw Object.assign(new Error('Archived items cannot receive movements'), { status: 409 });
      if (input.type === 'issue' || input.type === 'transfer' || (input.type === 'adjustment' && input.adjustmentDirection === 'decrease')) {
        const source = input.type === 'transfer' ? input.sourceLocation : input.location;
        const available = await getLocationQuantity(item._id, source, session);
        if (available < input.quantity) throw Object.assign(new Error('Insufficient stock at the selected location'), { status: 409 });
      }
      [created] = await Movement.create([{ ...input, recordedBy: actorId }], { session });
      await updateAlertCycle(item, session);
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
  } finally {
    await session.endSession();
  }
  return created;
}
