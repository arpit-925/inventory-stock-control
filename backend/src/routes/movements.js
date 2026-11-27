import { Router } from 'express';
import { z } from 'zod';
import Movement from '../models/Movement.js';
import StaffLocationAssignment from '../models/StaffLocationAssignment.js';
import { requireAuth, requireLocationAccess, requireRole } from '../middleware/auth.js';
import { recordMovement } from '../services/inventory.js';

const router = Router();
const id = z.string().regex(/^[a-f\d]{24}$/i);
const common = { item: id, quantity: z.number().positive(), reference: z.string().max(100).optional(), note: z.string().max(1000).optional() };
const movementSchema = z.discriminatedUnion('type', [
  z.object({ ...common, type: z.literal('receipt'), location: id }),
  z.object({ ...common, type: z.literal('issue'), location: id }),
  z.object({ ...common, type: z.literal('transfer'), sourceLocation: id, destinationLocation: id }),
  z.object({ ...common, type: z.literal('adjustment'), location: id, adjustmentDirection: z.enum(['increase', 'decrease']), reason: z.string().trim().min(1).max(500) }),
]);

router.post('/', requireAuth, requireRole('manager', 'staff'), requireLocationAccess, async (req, res) => {
  const input = movementSchema.parse(req.body);
  if (req.user.role === 'staff' && input.type === 'adjustment') return res.status(403).json({ message: 'Staff cannot record adjustments' });
  const movement = await recordMovement(input, req.user._id);
  return res.status(201).json(movement);
});

router.get('/', requireAuth, async (req, res) => {
  const { page = '1', limit = '25', item, type } = req.query;
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));
  const filter = {};
  let accessibleLocations = null;
  if (item && /^[a-f\d]{24}$/i.test(item)) filter.item = item;
  if (['receipt', 'issue', 'transfer', 'adjustment'].includes(type)) filter.type = type;
  if (req.user.role === 'staff') {
    const ids = await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location');
    accessibleLocations = new Set(ids.map(String));
    filter.$or = [{ location: { $in: ids } }, { sourceLocation: { $in: ids } }, { destinationLocation: { $in: ids } }];
  }
  const [data, total] = await Promise.all([
    Movement.find(filter).sort({ createdAt: -1, _id: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit)
      .populate('item', 'sku name').populate('location sourceLocation destinationLocation', 'name code').populate('recordedBy', 'name'),
    Movement.countDocuments(filter),
  ]);
  const safeData = data.map((movement) => {
    const row = movement.toObject();
    if (accessibleLocations && row.type === 'transfer') {
      if (!accessibleLocations.has(String(row.sourceLocation?._id))) row.sourceLocation = { name: 'Restricted location', code: 'Restricted' };
      if (!accessibleLocations.has(String(row.destinationLocation?._id))) row.destinationLocation = { name: 'Restricted location', code: 'Restricted' };
    }
    return row;
  });
  return res.json({ data: safeData, pagination: { page: safePage, limit: safeLimit, total, pages: Math.ceil(total / safeLimit) } });
});

export default router;
