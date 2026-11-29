const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 30;
const hits = new Map();

// Periodically clean up stale rate limit entries
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of hits.entries()) {
    if (now > record.resetTime) {
      hits.delete(key);
    }
  }
}, 60 * 1000).unref();

export function authRateLimiter(req, res, next) {
  if (process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit']) {
    return next();
  }
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const record = hits.get(ip) || { count: 0, resetTime: now + WINDOW_MS };

  if (now > record.resetTime) {
    record.count = 1;
    record.resetTime = now + WINDOW_MS;
  } else {
    record.count += 1;
  }
  hits.set(ip, record);

  if (record.count > MAX_REQUESTS) {
    const retrySecs = Math.ceil((record.resetTime - now) / 1000);
    res.setHeader('Retry-After', retrySecs);
    return res.status(429).json({
      message: 'Too many authentication attempts. Please try again in a few minutes.',
    });
  }
  return next();
}

export function clearRateLimitsForTesting() {
  hits.clear();
}
