import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import StaffLocationAssignment from '../models/StaffLocationAssignment.js';
import { env } from '../config/env.js';

export async function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    if (!token || !env.jwtSecret || env.jwtSecret.length < 32) return res.status(401).json({ message: 'Authentication required' });
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).select('name email role isActive');
    if (!user?.isActive) return res.status(401).json({ message: 'Account is unavailable' });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ message: 'Insufficient permissions' });
    return next();
  };
}

export async function canAccessLocation(user, locationId) {
  if (user.role === 'manager') return true;
  return Boolean(await StaffLocationAssignment.exists({ staff: user._id, location: locationId }));
}

export async function requireLocationAccess(req, res, next) {
  try {
    const body = req.body || {};
    const locationIds = [body.location, body.sourceLocation, body.destinationLocation, req.params.locationId]
      .filter(Boolean).map(String);
    if (!locationIds.length || req.user.role === 'manager') return next();
    const assignments = await StaffLocationAssignment.find({ staff: req.user._id, location: { $in: locationIds } }).distinct('location');
    if (new Set(assignments.map(String)).size !== new Set(locationIds).size) {
      return res.status(403).json({ message: 'You are not assigned to every requested location' });
    }
    return next();
  } catch (error) {
    return next(error);
  }
}
