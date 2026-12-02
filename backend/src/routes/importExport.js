import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Item from '../models/Item.js';
import Category from '../models/Category.js';
import Location from '../models/Location.js';
import ItemTimeline from '../models/ItemTimeline.js';
import StaffLocationAssignment from '../models/StaffLocationAssignment.js';
import { requireAuth, requireRole, canAccessLocation } from '../middleware/auth.js';
import { recordMovement, ledgerStockLookup, ledgerStockFields } from '../services/inventory.js';
import { csvDocument, parseCsvWithHeaders } from '../utils/csv.js';

const router = Router();
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ITEM_REQUIRED_HEADERS = ['sku', 'name', 'unit', 'category', 'reorderlevel'];
const RECEIPT_REQUIRED_HEADERS = ['sku', 'locationcode', 'quantity'];

function rowError(error) {
  if (error.code === 11000) return 'SKU already exists';
  if (error.name === 'ZodError') {
    return error.issues.map(({ path, message }) => `${path.join('.') || 'row'}: ${message}`).join('; ');
  }
  return error.message;
}

router.post('/items', requireAuth, requireRole('manager'), async (req, res) => {
  const rows = parseCsvWithHeaders(z.object({ csv: z.string().max(5_000_000) }).parse(req.body).csv, ITEM_REQUIRED_HEADERS);
  const report = [];
  for (const [index, row] of rows.entries()) {
    try {
      const input = z.object({
        sku: z.string().trim().min(1).max(64), name: z.string().trim().min(1).max(160),
        description: z.string().max(2000).optional(), unit: z.string().trim().min(1).max(32),
        category: z.string().trim().min(1), reorderlevel: z.coerce.number().min(0),
      }).parse(row);
      const category = await Category.findOne({
        $or: [
          { name: { $regex: `^${escapeRegex(input.category)}$`, $options: 'i' } },
          ...(/^[a-f\d]{24}$/i.test(input.category) ? [{ _id: input.category }] : []),
        ],
      });
      if (!category) throw new Error(`Unknown category: ${input.category}`);
      const session = await mongoose.startSession();
      let item;
      try {
        await session.withTransaction(async () => {
          [item] = await Item.create([{ sku: input.sku, name: input.name, description: input.description, unit: input.unit, category: category._id, reorderLevel: input.reorderlevel, createdBy: req.user._id }], { session });
          await ItemTimeline.create([{ item: item._id, eventType: 'item_created', performedBy: req.user._id }], { session });
        });
      } finally { await session.endSession(); }
      report.push({ row: index + 2, status: 'imported', sku: item.sku });
    } catch (error) {
      report.push({ row: index + 2, status: 'failed', reason: rowError(error) });
    }
  }
  return res.json({ total: rows.length, imported: report.filter(({ status }) => status === 'imported').length, failed: report.filter(({ status }) => status === 'failed').length, report });
});

router.post('/receipts', requireAuth, requireRole('manager'), async (req, res) => {
  const rows = parseCsvWithHeaders(z.object({ csv: z.string().max(5_000_000) }).parse(req.body).csv, RECEIPT_REQUIRED_HEADERS);
  const report = [];
  for (const [index, row] of rows.entries()) {
    try {
      const input = z.object({ sku: z.string().trim().min(1), locationcode: z.string().trim().min(1), quantity: z.coerce.number().positive(), reference: z.string().max(100).optional(), note: z.string().max(1000).optional() }).parse(row);
      const [item, location] = await Promise.all([
        Item.findOne({ sku: input.sku.toUpperCase(), isArchived: false }),
        Location.findOne({ code: input.locationcode.toUpperCase(), isActive: true }),
      ]);
      if (!item) throw new Error(`Active SKU not found: ${input.sku}`);
      if (!location) throw new Error(`Active location not found: ${input.locationcode}`);
      if (!(await canAccessLocation(req.user, location._id))) throw new Error('Not assigned to this location');
      const movement = await recordMovement({ type: 'receipt', item: item._id, quantity: input.quantity, location: location._id, reference: input.reference, note: input.note }, req.user._id);
      report.push({ row: index + 2, status: 'imported', movementId: movement.id });
    } catch (error) {
      report.push({ row: index + 2, status: 'failed', reason: rowError(error) });
    }
  }
  return res.json({ total: rows.length, imported: report.filter(({ status }) => status === 'imported').length, failed: report.filter(({ status }) => status === 'failed').length, report });
});

router.get('/stock.csv', requireAuth, async (req, res) => {
  let locationFilter = {};
  if (req.user.role === 'staff') {
    const assigned = await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location');
    locationFilter = { _id: { $in: assigned } };
  }
  const [items, locations] = await Promise.all([
    Item.aggregate([{ $match: { isArchived: false } }, ledgerStockLookup, ledgerStockFields(), { $project: { sku: 1, name: 1, unit: 1, stockByLocation: 1 } }, { $sort: { sku: 1 } }]),
    Location.find(locationFilter).sort({ code: 1 }),
  ]);
  const qty = new Map();
  for (const item of items) for (const entry of item.stockByLocation) qty.set(`${item._id}:${entry.location}`, entry.quantity);
  const rows = items.flatMap((item) => locations.map((location) => [item.sku, item.name, item.unit, location.code, location.name, qty.get(`${item._id}:${location._id}`) || 0]));
  const content = csvDocument(['sku', 'name', 'unit', 'location_code', 'location_name', 'on_hand'], rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="stock-by-location.csv"');
  return res.send(content);
});

export default router;
