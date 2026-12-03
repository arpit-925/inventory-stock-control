import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Item from '../models/Item.js';
import Movement from '../models/Movement.js';
import ItemTimeline from '../models/ItemTimeline.js';
import AlertState from '../models/AlertState.js';
import Location from '../models/Location.js';
import Category from '../models/Category.js';
import StaffLocationAssignment from '../models/StaffLocationAssignment.js';
import { requireAuth } from '../middleware/auth.js';
import { ledgerStockLookup, ledgerStockFields } from '../services/inventory.js';

const router = Router();
const dashboardQuery = z.object({
  weeks: z.enum(['4', '8', '12']).default('8'),
  location: z.string().regex(/^[a-f\d]{24}$/i).optional(),
});

router.get('/', requireAuth, async (req, res) => {
  const query = dashboardQuery.parse(req.query);
  const allowedLocationIds = req.user.role === 'staff'
    ? await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location')
    : await Location.find().distinct('_id');
  const requestedLocation = query.location ? new mongoose.Types.ObjectId(query.location) : null;
  if (requestedLocation && !allowedLocationIds.some((id) => String(id) === String(requestedLocation))) {
    return res.status(403).json({ message: 'You are not assigned to this location' });
  }

  const locationIds = requestedLocation ? [requestedLocation] : allowedLocationIds;
  const scopeStockByLocation = req.user.role === 'staff' || Boolean(requestedLocation);
  const scopeMovements = req.user.role === 'staff' || Boolean(requestedLocation);
  const movementAccess = scopeMovements ? { $or: [
    { location: { $in: locationIds } }, { sourceLocation: { $in: locationIds } }, { destinationLocation: { $in: locationIds } },
  ] } : {};
  const stockScopeStages = scopeStockByLocation ? [{ $set: {
    stockByLocation: { $filter: { input: '$stockByLocation', as: 'entry', cond: { $in: ['$$entry.location', locationIds] } } },
  } }, { $set: { onHand: { $sum: '$stockByLocation.quantity' } } }] : [];

  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const weeks = Number(query.weeks);
  const chartStart = new Date(monday);
  chartStart.setUTCDate(chartStart.getUTCDate() - (weeks - 1) * 7);

  const lowStockPipeline = [
    // Alert count/list use the global ledger balance, regardless of dashboard
    // location or staff scope, so every surface reports the same definition.
    { $match: { isArchived: false } }, ledgerStockLookup, ledgerStockFields(),
    { $match: { $expr: { $lte: ['$onHand', '$reorderLevel'] } } },
  ];
  const activeAlertStages = [
    { $lookup: { from: 'alertstates', localField: '_id', foreignField: 'item', as: 'alertState' } },
    { $set: { isAlertDismissed: { $ifNull: [{ $arrayElemAt: ['$alertState.isDismissed', 0] }, false] } } },
    { $match: { isAlertDismissed: false } },
  ];
  const [activeItems, lowStock, movementsToday, distinctItemsMoved, categoryStock, locationStock, movementWeeks, recentMovements, lowStockItems] = await Promise.all([
    Item.countDocuments({ isArchived: false }),
    Item.aggregate([...lowStockPipeline, ...activeAlertStages, { $count: 'count' }]),
    Movement.countDocuments({ ...movementAccess, createdAt: { $gte: today } }),
    Movement.distinct('item', { ...movementAccess, createdAt: { $gte: monday } }),
    Item.aggregate([
      { $match: { isArchived: false } }, ledgerStockLookup, ledgerStockFields(), ...stockScopeStages,
      { $group: { _id: '$category', onHand: { $sum: { $sum: '$stockByLocation.quantity' } } } },
      { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } }, { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, categoryId: '$_id', category: { $ifNull: ['$category.name', 'Uncategorized'] }, onHand: 1 } }, { $sort: { onHand: -1 } },
    ]),
    Item.aggregate([
      { $match: { isArchived: false } }, ledgerStockLookup, ledgerStockFields(), { $unwind: '$stockByLocation' },
      { $match: { 'stockByLocation.location': { $in: locationIds } } },
      { $group: { _id: '$stockByLocation.location', onHand: { $sum: '$stockByLocation.quantity' } } },
      { $lookup: { from: 'locations', localField: '_id', foreignField: '_id', as: 'location' } }, { $unwind: '$location' },
      { $project: { _id: 0, locationId: '$_id', location: '$location.name', code: '$location.code', onHand: 1 } }, { $sort: { onHand: -1 } },
    ]),
    Movement.aggregate([
      { $match: { ...movementAccess, type: { $in: ['receipt', 'issue'] }, createdAt: { $gte: chartStart } } },
      { $group: { _id: { week: { $dateTrunc: { date: '$createdAt', unit: 'week', startOfWeek: 'monday', timezone: 'UTC' } }, type: '$type' }, quantity: { $sum: '$quantity' } } },
    ]),
    Movement.find(movementAccess).sort({ createdAt: -1, _id: -1 }).limit(6)
      .populate('item', 'sku name unit').populate('location sourceLocation destinationLocation', 'name code').populate('recordedBy', 'name'),
    Item.aggregate([
      ...lowStockPipeline, ...activeAlertStages,
      { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'category' } }, { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      { $project: { sku: 1, name: 1, category: '$category.name', onHand: 1, reorderLevel: 1 } },
      { $sort: { onHand: 1, name: 1 } }, { $limit: 6 },
    ]),
  ]);

  const chart = [];
  for (let index = 0; index < weeks; index += 1) {
    const week = new Date(chartStart);
    week.setUTCDate(week.getUTCDate() + index * 7);
    const bucket = { week: week.toISOString().slice(0, 10), receipts: 0, issues: 0 };
    for (const row of movementWeeks) {
      if (new Date(row._id.week).toISOString().slice(0, 10) === bucket.week) bucket[row._id.type === 'receipt' ? 'receipts' : 'issues'] = row.quantity;
    }
    chart.push(bucket);
  }

  const [allCategories, allLocations, alertStates] = await Promise.all([
    Category.find().select('name'),
    Location.find({ _id: { $in: locationIds } }).select('name code'),
    AlertState.find({ item: { $in: lowStockItems.map(({ _id }) => _id) } }).select('item isDismissed'),
  ]);
  const categoryTotals = new Map(categoryStock.map((row) => [row.category, row.onHand]));
  const locationTotals = new Map(locationStock.map((row) => [row.code, row.onHand]));
  const alertMap = new Map(alertStates.map(({ item, isDismissed }) => [String(item), isDismissed]));

  let activityItems = null;
  if (scopeMovements) activityItems = await Movement.distinct('item', movementAccess);
  const activityFilter = activityItems ? { item: { $in: activityItems } } : {};
  const recentActivity = await ItemTimeline.find(activityFilter).sort({ createdAt: -1, _id: -1 }).limit(6)
    .populate('item', 'sku name').populate('performedBy', 'name');

  const permittedLocations = new Set(locationIds.map(String));
  const safeRecentMovements = recentMovements.map((movement) => {
    const row = movement.toObject();
    if (req.user.role === 'staff' && row.type === 'transfer') {
      if (!permittedLocations.has(String(row.sourceLocation?._id))) row.sourceLocation = { name: 'Restricted location', code: 'Restricted' };
      if (!permittedLocations.has(String(row.destinationLocation?._id))) row.destinationLocation = { name: 'Restricted location', code: 'Restricted' };
    }
    return row;
  });

  return res.json({
    filters: { weeks, location: requestedLocation ? String(requestedLocation) : '' },
    metrics: { activeItems, lowStock: lowStock[0]?.count || 0, movementsToday, distinctItemsMovedThisWeek: distinctItemsMoved.length },
    categoryStock: allCategories.map(({ name }) => ({ category: name, onHand: categoryTotals.get(name) || 0 })),
    locationStock: allLocations.map(({ name, code, _id }) => ({ locationId: String(_id), location: name, code, onHand: locationTotals.get(code) || 0 })),
    movementWeeks: chart,
    lowStockItems: lowStockItems.map((item) => ({ ...item, isDismissed: alertMap.get(String(item._id)) || false })),
    recentMovements: safeRecentMovements,
    recentActivity,
  });
});

export default router;
