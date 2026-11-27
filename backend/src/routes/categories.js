import { Router } from 'express';
import { z } from 'zod';
import Category from '../models/Category.js';
import Item from '../models/Item.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
const categoryInput = z.object({ name: z.string().trim().min(1).max(80), description: z.string().max(500).optional() });

router.get('/', requireAuth, async (_req, res) => {
  const data = await Category.aggregate([
    { $lookup: { from: 'items', localField: '_id', foreignField: 'category', as: 'items' } },
    { $project: { name: 1, description: 1, createdAt: 1, itemCount: { $size: '$items' } } },
    { $sort: { name: 1 } },
  ]);
  return res.json(data);
});

router.post('/', requireAuth, requireRole('manager'), async (req, res) => {
  const input = categoryInput.parse(req.body);
  const category = await Category.create({ ...input, createdBy: req.user._id });
  return res.status(201).json(category);
});

router.patch('/:id', requireAuth, requireRole('manager'), async (req, res) => {
  const input = categoryInput.partial().parse(req.body);
  const category = await Category.findByIdAndUpdate(req.params.id, input, { returnDocument: 'after', runValidators: true });
  if (!category) return res.status(404).json({ message: 'Category not found' });
  return res.json(category);
});

router.delete('/:id', requireAuth, requireRole('manager'), async (req, res) => {
  if (await Item.exists({ category: req.params.id })) return res.status(409).json({ message: 'Move or archive associated items before deleting this category' });
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) return res.status(404).json({ message: 'Category not found' });
  return res.status(204).end();
});

export default router;
