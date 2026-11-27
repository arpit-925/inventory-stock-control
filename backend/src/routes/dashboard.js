import { Router } from 'express';
import Item from '../models/Item.js';
import Movement from '../models/Movement.js';
import Location from '../models/Location.js';
import Category from '../models/Category.js';
import StaffLocationAssignment from '../models/StaffLocationAssignment.js';
import { requireAuth } from '../middleware/auth.js';
import { ledgerStockLookup, ledgerStockFields } from '../services/inventory.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const chartStart = new Date(monday);
  chartStart.setUTCDate(chartStart.getUTCDate() - 49);
  const locationIds = req.user.role === 'staff'
    ? await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location')
    : await Location.find().distinct('_id');
  const movementAccess = req.user.role === 'manager' ? {} : { $or: [
    { location: { $in: locationIds } }, { sourceLocation: { $in: locationIds } }, { destinationLocation: { $in: locationIds } },
  ] };

  const [activeItems, lowStock, movementsToday, distinctItemsMoved, categoryStock, locationStock, movementWeeks] = await Promise.all([
    Item.countDocuments({ isArchived: false }),
    Item.aggregate([
      { $match: { isArchived: false } }, ledgerStockLookup, ledgerStockFields(),
      ...(req.user.role === 'staff' ? [{ $set: {
        stockByLocation: { $filter: { input: '$stockByLocation', as: 'entry', cond: { $in: ['$$entry.location', locationIds] } } },
      } }, { $set: { onHand: { $sum: '$stockByLocation.quantity' } } }] : []),
      { $match: { $expr: { $lte: ['$onHand', '$reorderLevel'] } } }, { $count: 'count' },
    ]),
    Movement.countDocuments({ ...movementAccess, createdAt: { $gte: today } }),
    Movement.distinct('item', { ...movementAccess, createdAt: { $gte: monday } }),
    Item.aggregate([
      { $match: { isArchived: false } }, ledgerStockLookup, ledgerStockFields(),
      { $set: { stockByLocation: { $filter: { input: '$stockByLocation', as: 'entry', cond: { $in: ['$$entry.location', locationIds] } } } } },
      { $group: { _id: '$category', onHand: { $sum: { $sum: '$stockByLocation.quantity' } } } },
      { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } }, { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, category: { $ifNull: ['$category.name', 'Uncategorized'] }, onHand: 1 } }, { $sort: { onHand: -1 } },
    ]),
    Item.aggregate([
      { $match: { isArchived: false } }, ledgerStockLookup, ledgerStockFields(), { $unwind: '$stockByLocation' },
      { $match: { 'stockByLocation.location': { $in: locationIds } } },
      { $group: { _id: '$stockByLocation.location', onHand: { $sum: '$stockByLocation.quantity' } } },
      { $lookup: { from: 'locations', localField: '_id', foreignField: '_id', as: 'location' } }, { $unwind: '$location' },
      { $project: { _id: 0, location: '$location.name', code: '$location.code', onHand: 1 } }, { $sort: { onHand: -1 } },
    ]),
    Movement.aggregate([
      { $match: { ...movementAccess, type: { $in: ['receipt', 'issue'] }, createdAt: { $gte: chartStart } } },
      { $group: { _id: { week: { $dateTrunc: { date: '$createdAt', unit: 'week', startOfWeek: 'monday', timezone: 'UTC' } }, type: '$type' }, quantity: { $sum: '$quantity' } } },
    ]),
  ]);

  const chart = [];
  for (let index = 0; index < 8; index += 1) {
    const week = new Date(chartStart);
    week.setUTCDate(week.getUTCDate() + index * 7);
    const bucket = { week: week.toISOString().slice(0, 10), receipts: 0, issues: 0 };
    // Each returned row is one movement type in a week.
    for (const row of movementWeeks) {
      if (new Date(row._id.week).toISOString().slice(0, 10) === bucket.week) bucket[row._id.type === 'receipt' ? 'receipts' : 'issues'] = row.quantity;
    }
    chart.push(bucket);
  }
  const [allCategories, allLocations] = await Promise.all([
    Category.find().select('name'),
    Location.find({ _id: { $in: locationIds } }).select('name code'),
  ]);
  const categoryTotals = new Map(categoryStock.map((row) => [row.category, row.onHand]));
  const locationTotals = new Map(locationStock.map((row) => [row.code, row.onHand]));
  return res.json({
    metrics: { activeItems, lowStock: lowStock[0]?.count || 0, movementsToday, distinctItemsMovedThisWeek: distinctItemsMoved.length },
    categoryStock: allCategories.map(({ name }) => ({ category: name, onHand: categoryTotals.get(name) || 0 })),
    locationStock: allLocations.map(({ name, code }) => ({ location: name, code, onHand: locationTotals.get(code) || 0 })),
    movementWeeks: chart,
  });
});

export default router;
