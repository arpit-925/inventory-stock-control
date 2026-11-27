import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '../models/User.js';
import Location from '../models/Location.js';
import StaffLocationAssignment from '../models/StaffLocationAssignment.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
const staffInput = z.object({ name: z.string().trim().min(1).max(100), email: z.email().transform((value) => value.toLowerCase()), password: z.string().min(12).max(200) });

router.get('/', requireAuth, requireRole('manager'), async (_req, res) => {
  const staff = await User.find({ role: 'staff' }).select('name email isActive createdAt').sort({ name: 1 }).lean();
  const assignments = await StaffLocationAssignment.find({ staff: { $in: staff.map(({ _id }) => _id) } }).populate('location', 'name code').lean();
  const byStaff = new Map();
  for (const assignment of assignments) {
    const key = String(assignment.staff);
    byStaff.set(key, [...(byStaff.get(key) || []), assignment.location]);
  }
  return res.json(staff.map((user) => ({ ...user, locations: byStaff.get(String(user._id)) || [] })));
});

router.post('/', requireAuth, requireRole('manager'), async (req, res) => {
  const input = staffInput.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ name: input.name, email: input.email, passwordHash, role: 'staff' });
  return res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive });
});

router.patch('/:id/locations', requireAuth, requireRole('manager'), async (req, res) => {
  const { locationIds } = z.object({ locationIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(100) }).parse(req.body);
  const staff = await User.findOne({ _id: req.params.id, role: 'staff' });
  if (!staff) return res.status(404).json({ message: 'Staff member not found' });
  const uniqueIds = [...new Set(locationIds)];
  const activeCount = await Location.countDocuments({ _id: { $in: uniqueIds }, isActive: true });
  if (activeCount !== uniqueIds.length) return res.status(400).json({ message: 'One or more locations are invalid or inactive' });
  await StaffLocationAssignment.deleteMany({ staff: staff._id, location: { $nin: uniqueIds } });
  for (const location of uniqueIds) {
    await StaffLocationAssignment.updateOne(
      { staff: staff._id, location },
      { $setOnInsert: { staff: staff._id, location, assignedBy: req.user._id } },
      { upsert: true },
    );
  }
  return res.json({ staff: staff.id, locationIds: uniqueIds });
});

router.patch('/:id/status', requireAuth, requireRole('manager'), async (req, res) => {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  const user = await User.findOneAndUpdate({ _id: req.params.id, role: 'staff' }, { isActive }, { returnDocument: 'after' }).select('name email role isActive');
  if (!user) return res.status(404).json({ message: 'Staff member not found' });
  return res.json(user);
});

export default router;
