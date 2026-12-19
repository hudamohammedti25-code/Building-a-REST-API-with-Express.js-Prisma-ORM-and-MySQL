// Maintenance mode: when process.env.MAINTENANCE === 'true', every request except
// the allowed ones (by default GET /health) is answered with 503 + Retry-After.
// The variable is read on every request, so the mode can be switched without
// rebuilding the app (and tests can switch it on and off).
export const maintenanceMode = ({
  retryAfterSeconds = 120,
  allow = [{ method: 'GET', path: '/health' }],
} = {}) => (req, res, next) => {
  if (process.env.MAINTENANCE !== 'true') return next();
  if (allow.some((r) => r.method === req.method && r.path === req.path)) return next();

  res.set('Retry-After', String(retryAfterSeconds));
  res.status(503).json({ error: 'Service temporarily unavailable: maintenance in progress' });
};
