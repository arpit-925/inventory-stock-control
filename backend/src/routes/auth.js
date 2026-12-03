import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(200),
});

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required').max(100),
  email: z.string().email('Please enter a valid email address').transform((value) => value.toLowerCase()),
  password: z.string().min(12, 'Password must be at least 12 characters').max(200),
});

router.get('/setup-status', async (_req, res) => {
  const managerExists = Boolean(await User.exists({ role: 'manager', isActive: true }));
  const userCount = await User.countDocuments({ isActive: true });
  return res.json({
    isInitialized: managerExists,
    hasManager: managerExists,
    totalActiveUsers: userCount,
  });
});

router.post('/register', authRateLimiter, async (req, res, next) => {
  const input = registerSchema.parse(req.body);
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    return res.status(503).json({ message: 'Authentication is not configured with a strong secret' });
  }

  try {
    if (await User.exists({ role: 'manager' })) {
      return res.status(403).json({ message: 'Workspace has already been initialized. Please sign in or contact your workspace manager.' });
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'manager',
      isInitialManager: true,
      isActive: true,
    });
    const token = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
    return res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      isInitialManager: true,
    });
  } catch (error) {
    if (error?.code === 11000) {
      if (await User.exists({ role: 'manager' })) {
        return res.status(403).json({ message: 'Workspace has already been initialized. Please sign in or contact your workspace manager.' });
      }
      if (await User.exists({ email: input.email })) {
        return res.status(409).json({ message: 'An account with this email address already exists' });
      }
    }
    return next(error);
  }
});

router.post('/login', authRateLimiter, async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(input.password, user.passwordHash))) {
    return res.status(401).json({ message: 'Email or password is incorrect' });
  }
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    return res.status(503).json({ message: 'Authentication is not configured with a strong secret' });
  }
  const token = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

router.get('/me', requireAuth, (req, res) => res.json({
  id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role,
}));

export default router;
