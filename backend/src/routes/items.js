import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import Item from '../models/Item.js';
import Category from '../models/Category.js';
import Location from '../models/Location.js';
import Movement from '../models/Movement.js';
import ItemTimeline from '../models/ItemTimeline.js';
import StaffLocationAssignment from '../models/StaffLocationAssignment.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ledgerStockLookup, ledgerStockFields, ensureInventoryGuard, lockInventoryItem, updateAlertCycle } from '../services/inventory.js';

const router = Router();
const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const optionalBarcode = z.preprocess(
  (value) => (value === undefined ? undefined : value === null ? '' : String(value).trim()),
  z.string().max(128).optional(),
);
const itemInput = z.object({
  sku: z.string().trim().min(1).max(64), barcode: optionalBarcode, name: z.string().trim().min(1).max(160),
  description: z.string().max(2000).optional(), unit: z.string().trim().min(1).max(32),
  category: objectId, reorderLevel: z.number().min(0),
});
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', requireAuth, async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter = {};
  if (req.query.archived === 'true') filter.isArchived = true;
  else if (req.query.archived !== 'all') filter.isArchived = false;
  if (req.query.category) {
    if (!mongoose.isValidObjectId(req.query.category) || !(await Category.exists({ _id: req.query.category }))) {
      return res.status(400).json({ message: 'Invalid category filter' });
    }
    filter.category = new mongoose.Types.ObjectId(req.query.category);
  }
  if (req.query.q) {
    const term = escapeRegex(String(req.query.q).slice(0, 100));
    filter.$or = [
      { name: { $regex: term, $options: 'i' } },
      { sku: { $regex: term, $options: 'i' } },
      { barcode: { $regex: term, $options: 'i' } },
    ];
  }
  const assignedLocations = req.user.role === 'staff'
    ? await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location')
    : null;
  const sortFields = { name: 'name', onHand: 'onHand', reorderLevel: 'reorderLevel' };
  const sortField = sortFields[req.query.sort] || 'name';
  const sortDirection = req.query.direction === 'desc' ? -1 : 1;
  const pipeline = [
    { $match: filter }, ledgerStockLookup, ledgerStockFields(),
    { $set: { isLowStock: { $lte: ['$onHand', '$reorderLevel'] } } },
  ];
  if (assignedLocations) pipeline.push({ $set: {
    stockByLocation: { $filter: { input: '$stockByLocation', as: 'entry', cond: { $in: ['$$entry.location', assignedLocations] } } },
  } }, { $set: { onHand: { $sum: '$stockByLocation.quantity' } } });
  if (req.query.lowStock === 'true') pipeline.push({ $match: { isLowStock: true } });
  if (req.query.location) {
    if (!mongoose.isValidObjectId(req.query.location) || !(await Location.exists({ _id: req.query.location }))) {
      return res.status(400).json({ message: 'Invalid location filter' });
    }
    const locationId = new mongoose.Types.ObjectId(req.query.location);
    pipeline.push({ $match: { $expr: { $gt: [{ $size: { $filter: { input: '$stockByLocation', as: 'stock', cond: { $and: [{ $eq: ['$$stock.location', locationId] }, { $gt: ['$$stock.quantity', 0] }] } } } }, 0] } } });
  }
  pipeline.push({ $facet: {
    data: [
      { $sort: { [sortField]: sortDirection, _id: 1 } }, { $skip: (page - 1) * limit }, { $limit: limit },
      { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'category' } },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      { $project: { sku: 1, barcode: 1, name: 1, description: 1, unit: 1, category: { _id: '$category._id', name: '$category.name' }, reorderLevel: 1, isArchived: 1, isLowStock: 1, onHand: 1, stockByLocation: 1, createdAt: 1, updatedAt: 1 } },
    ],
    metadata: [{ $count: 'total' }],
  } });
  const [result] = await Item.aggregate(pipeline);
  const stockLocationIds = [...new Set((result?.data || []).flatMap((row) => row.stockByLocation.map((entry) => String(entry.location))))];
  const locations = await Location.find({ _id: { $in: stockLocationIds } }).select('name code');
  const locationMap = new Map(locations.map((location) => [String(location._id), location]));
  const data = (result?.data || []).map((row) => ({
    ...row,
    stockByLocation: row.stockByLocation.map((entry) => ({ ...entry, location: locationMap.get(String(entry.location)) || entry.location })),
  }));
  const total = result?.metadata[0]?.total || 0;
  return res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

router.post('/', requireAuth, requireRole('manager'), async (req, res) => {
  const input = itemInput.parse(req.body);
  if (!(await Category.exists({ _id: input.category }))) return res.status(400).json({ message: 'Category not found' });
  const session = await mongoose.startSession();
  let item;
  try {
    await session.withTransaction(async () => {
      [item] = await Item.create([{ ...input, barcode: input.barcode || undefined, createdBy: req.user._id }], { session });
      await ItemTimeline.create([{ item: item._id, eventType: 'item_created', performedBy: req.user._id }], { session });
    });
  } finally { await session.endSession(); }
  return res.status(201).json(item);
});

router.get('/lookup', requireAuth, async (req, res) => {
  const { code } = z.object({ code: z.string().trim().min(1, 'Enter a barcode or SKU').max(128) }).parse({
    code: req.query.code ?? req.query.q,
  });
  const normalized = code.trim().toUpperCase();
  const assignedLocations = req.user.role === 'staff'
    ? await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location')
    : null;
  const pipeline = [
    { $match: { isArchived: false, $or: [{ barcode: normalized }, { sku: normalized }] } },
    ledgerStockLookup,
    ledgerStockFields(),
    { $set: { isLowStock: { $lte: ['$onHand', '$reorderLevel'] } } },
    ...(assignedLocations ? [{
      $set: {
        stockByLocation: { $filter: { input: '$stockByLocation', as: 'entry', cond: { $in: ['$$entry.location', assignedLocations] } } },
      },
    }, { $set: { onHand: { $sum: '$stockByLocation.quantity' } } }] : []),
    { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'category' } },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    { $project: { sku: 1, barcode: 1, name: 1, description: 1, unit: 1, category: { _id: '$category._id', name: '$category.name' }, reorderLevel: 1, isArchived: 1, isLowStock: 1, onHand: 1, stockByLocation: 1 } },
    { $limit: 1 },
  ];
  const [item] = await Item.aggregate(pipeline);
  if (!item) return res.status(404).json({ message: 'No active item found matching that barcode or SKU' });
  const stockLocationIds = [...new Set((item.stockByLocation || []).map((entry) => String(entry.location)))];
  const locations = await Location.find({ _id: { $in: stockLocationIds } }).select('name code');
  const locationMap = new Map(locations.map((location) => [String(location._id), location]));
  return res.json({
    ...item,
    stockByLocation: (item.stockByLocation || []).map((entry) => ({ ...entry, location: locationMap.get(String(entry.location)) || entry.location })),
  });
});

router.get('/:id', requireAuth, async (req, res) => {
  const item = await Item.findById(req.params.id).populate('category', 'name');
  if (!item) return res.status(404).json({ message: 'Item not found' });
  const permittedLocationIds = req.user.role === 'staff' ? await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location') : null;
  const movementFilter = { item: item._id };
  if (permittedLocationIds) movementFilter.$or = [
    { location: { $in: permittedLocationIds } },
    { sourceLocation: { $in: permittedLocationIds } },
    { destinationLocation: { $in: permittedLocationIds } },
  ];
  const [stockRows, movements, timeline] = await Promise.all([
    Item.aggregate([{ $match: { _id: item._id } }, ledgerStockLookup, ledgerStockFields()]),
    Movement.find(movementFilter).sort({ createdAt: 1, _id: 1 }).populate('location sourceLocation destinationLocation', 'name code').populate('recordedBy', 'name'),
    ItemTimeline.find({ item: item._id }).sort({ createdAt: 1, _id: 1 }).populate('performedBy', 'name'),
  ]);
  const stockByLocation = (stockRows[0]?.stockByLocation || []).filter((entry) => !permittedLocationIds || permittedLocationIds.some((id) => String(id) === String(entry.location)));
  const locationIds = stockByLocation.map(({ location }) => location);
  const locations = await Location.find({ _id: { $in: locationIds } }).select('name code');
  const locationMap = new Map(locations.map((location) => [String(location._id), location]));
  const safeMovements = movements.map((movement) => {
    const row = movement.toObject();
    if (permittedLocationIds && row.type === 'transfer') {
      if (!permittedLocationIds.some((locationId) => String(locationId) === String(row.sourceLocation?._id))) row.sourceLocation = { name: 'Restricted location', code: 'Restricted' };
      if (!permittedLocationIds.some((locationId) => String(locationId) === String(row.destinationLocation?._id))) row.destinationLocation = { name: 'Restricted location', code: 'Restricted' };
    }
    return row;
  });
  return res.json({
    item,
    isLowStock: (stockRows[0]?.onHand || 0) <= item.reorderLevel,
    stockByLocation: stockByLocation.map((entry) => ({ ...entry, location: locationMap.get(String(entry.location)) || entry.location })),
    movements: safeMovements,
    timeline,
  });
});

router.patch('/:id', requireAuth, requireRole('manager'), async (req, res) => {
  const input = itemInput.partial().parse(req.body);
  if (input.category && !(await Category.exists({ _id: input.category }))) return res.status(400).json({ message: 'Category not found' });
  if (input.reorderLevel !== undefined && mongoose.isValidObjectId(req.params.id)) {
    await ensureInventoryGuard(req.params.id);
  }
  const session = await mongoose.startSession();
  let item;
  try {
    await session.withTransaction(async () => {
      item = await Item.findById(req.params.id).session(session);
      if (!item) return;
      if (input.reorderLevel !== undefined) {
        await lockInventoryItem(item._id, session);
      }
      const events = [];
      let reorderLevelChanged = false;
      for (const field of ['sku', 'barcode', 'name', 'description', 'unit', 'category', 'reorderLevel']) {
        if (input[field] !== undefined) {
          const normalizedValue = field === 'sku' ? input[field].trim().toUpperCase()
            : field === 'barcode' ? (input[field].trim().toUpperCase() || undefined)
              : ['description', 'unit'].includes(field) ? input[field].trim()
                : input[field];
          if (String(normalizedValue ?? '') === String(item[field] ?? '')) continue;
          if (field === 'reorderLevel') reorderLevelChanged = true;
          let oldValue = item[field] ?? null;
          let newValue = normalizedValue ?? null;
          if (field === 'category') {
            const [oldCategory, newCategory] = await Promise.all([
              Category.findById(item.category).select('name').session(session),
              Category.findById(input.category).select('name').session(session),
            ]);
            oldValue = oldCategory?.name || String(item.category);
            newValue = newCategory?.name || String(input.category);
          }
          events.push({ item: item._id, eventType: 'field_changed', field, oldValue, newValue, performedBy: req.user._id });
        }
      }
      const patch = { ...input };
      if (Object.hasOwn(patch, 'barcode')) patch.barcode = patch.barcode || undefined;
      Object.assign(item, patch);
      await item.save({ session });
      if (events.length) await ItemTimeline.insertMany(events, { session });
      if (reorderLevelChanged) await updateAlertCycle(item, session, { forceReopen: true });
    }
    );
  } finally { await session.endSession(); }
  if (!item) return res.status(404).json({ message: 'Item not found' });
  return res.json(item);
});

router.post('/:id/archive', requireAuth, requireRole('manager'), async (req, res) => {
  await ensureInventoryGuard(req.params.id);
  const session = await mongoose.startSession();
  let item;
  try { await session.withTransaction(async () => { await lockInventoryItem(req.params.id, session); item = await Item.findByIdAndUpdate(req.params.id, { isArchived: true }, { returnDocument: 'after', session }); }); }
  finally { await session.endSession(); }
  if (!item) return res.status(404).json({ message: 'Item not found' });
  return res.json(item);
});

router.post('/:id/restore', requireAuth, requireRole('manager'), async (req, res) => {
  await ensureInventoryGuard(req.params.id);
  const session = await mongoose.startSession();
  let item;
  try { await session.withTransaction(async () => { await lockInventoryItem(req.params.id, session); item = await Item.findByIdAndUpdate(req.params.id, { isArchived: false }, { returnDocument: 'after', session }); }); }
  finally { await session.endSession(); }
  if (!item) return res.status(404).json({ message: 'Item not found' });
  return res.json(item);
});

router.post('/:id/notes', requireAuth, async (req, res) => {
  const input = z.object({ note: z.string().trim().min(1).max(2000) }).parse(req.body);
  if (!(await Item.exists({ _id: req.params.id }))) return res.status(404).json({ message: 'Item not found' });
  const event = await ItemTimeline.create({ item: req.params.id, eventType: 'note', note: input.note, performedBy: req.user._id });
  return res.status(201).json(event);
});

export default router;
