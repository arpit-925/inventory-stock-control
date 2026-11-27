import { Router } from 'express';
import { z } from 'zod';
import Item from '../models/Item.js';
import AlertState from '../models/AlertState.js';
import StaffLocationAssignment from '../models/StaffLocationAssignment.js';
import mongoose from 'mongoose';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ledgerStockLookup, ledgerStockFields, getItemTotalQuantity, ensureInventoryGuard, lockInventoryItem } from '../services/inventory.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const locationIds = req.user.role === 'staff'
    ? await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location')
    : null;
  const rows = await Item.aggregate([
    { $match: { isArchived: false } }, ledgerStockLookup, ledgerStockFields(),
    ...(locationIds ? [{ $set: {
      stockByLocation: { $filter: { input: '$stockByLocation', as: 'entry', cond: { $in: ['$$entry.location', locationIds] } } },
    } }, { $set: { onHand: { $sum: '$stockByLocation.quantity' } } }] : []),
    { $match: { $expr: { $lte: ['$onHand', '$reorderLevel'] } } },
    { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'category' } },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    { $project: { sku: 1, name: 1, reorderLevel: 1, onHand: 1, category: '$category.name' } },
    { $sort: { name: 1 } },
  ]);
  const states = await AlertState.find({ item: { $in: rows.map((row) => row._id) } }).lean();
  const stateMap = new Map(states.map((state) => [String(state.item), state]));
  return res.json(rows.map((row) => ({ ...row, isDismissed: stateMap.get(String(row._id))?.isDismissed || false })));
});

router.post('/:itemId/dismiss', requireAuth, requireRole('manager'), async (req, res) => {
  const { itemId } = z.object({ itemId: z.string().regex(/^[a-f\d]{24}$/i) }).parse(req.params);
  const item = await Item.findOne({ _id: itemId, isArchived: false });
  if (!item) return res.status(404).json({ message: 'Active item not found' });
  await ensureInventoryGuard(item._id);
  const session = await mongoose.startSession();
  let state;
  try {
    await session.withTransaction(async () => {
      await lockInventoryItem(item._id, session);
      if (await getItemTotalQuantity(item._id, session) > item.reorderLevel) {
        throw Object.assign(new Error('This item is above its reorder level'), { status: 409 });
      }
      state = await AlertState.findOneAndUpdate(
        { item: item._id },
        { $set: { isDismissed: true, dismissedBy: req.user._id, dismissedAt: new Date() }, $setOnInsert: { item: item._id } },
        { upsert: true, returnDocument: 'after', session },
      );
    });
  } finally { await session.endSession(); }
  return res.json(state);
});

router.get('/count', requireAuth, async (req, res) => {
  const locationIds = req.user.role === 'staff'
    ? await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location')
    : null;
  const items = await Item.aggregate([
    { $match: { isArchived: false } }, ledgerStockLookup, ledgerStockFields(),
    ...(locationIds ? [{ $set: {
      stockByLocation: { $filter: { input: '$stockByLocation', as: 'entry', cond: { $in: ['$$entry.location', locationIds] } } },
    } }, { $set: { onHand: { $sum: '$stockByLocation.quantity' } } }] : []),
    { $match: { $expr: { $lte: ['$onHand', '$reorderLevel'] } } },
  ]);
  const states = await AlertState.find({ item: { $in: items.map(({ _id }) => _id) }, isDismissed: true }).distinct('item');
  const dismissed = new Set(states.map(String));
  return res.json({ count: items.filter(({ _id }) => !dismissed.has(String(_id))).length });
});

export default router;
