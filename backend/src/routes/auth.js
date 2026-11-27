import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const loginSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(200),
});

router.post('/login', async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(input.password, user.passwordHash))) {
    return res.status(401).json({ message: 'Email or password is incorrect' });
  }
  if (!env.jwtSecret || env.jwtSecret.length < 32) return res.status(503).json({ message: 'Authentication is not configured with a strong secret' });
  const token = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

router.get('/me', requireAuth, (req, res) => res.json({
  id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role,
}));

export default router;
