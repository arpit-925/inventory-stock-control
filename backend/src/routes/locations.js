import { Router } from 'express';
import { z } from 'zod';
import Location from '../models/Location.js';
import StaffLocationAssignment from '../models/StaffLocationAssignment.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
const locationInput = z.object({
  name: z.string().trim().min(1).max(120), code: z.string().trim().min(1).max(24),
  address: z.string().max(300).optional(), description: z.string().max(500).optional(), isActive: z.boolean().optional(),
});

router.get('/', requireAuth, async (req, res) => {
  let filter = {};
  if (req.user.role === 'staff') {
    const ids = await StaffLocationAssignment.find({ staff: req.user._id }).distinct('location');
    filter = { _id: { $in: ids } };
  }
  const data = await Location.find(filter).sort({ name: 1 });
  return res.json(data);
});

router.post('/', requireAuth, requireRole('manager'), async (req, res) => {
  const location = await Location.create({ ...locationInput.parse(req.body), createdBy: req.user._id });
  return res.status(201).json(location);
});

router.patch('/:id', requireAuth, requireRole('manager'), async (req, res) => {
  const location = await Location.findByIdAndUpdate(req.params.id, locationInput.partial().parse(req.body), { returnDocument: 'after', runValidators: true });
  if (!location) return res.status(404).json({ message: 'Location not found' });
  return res.json(location);
});

export default router;
