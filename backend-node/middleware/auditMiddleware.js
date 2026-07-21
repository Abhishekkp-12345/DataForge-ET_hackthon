/* ============================================================
   auditMiddleware.js — Automatically log API actions
   DRISHTI v4.1
   ============================================================ */

const AuditLog = require('../models/AuditLog');

const MODULE_MAP = {
  '/api/auth':      'Auth',
  '/api/cases':     'Cases',
  '/api/fusion':    'Fusion',
  '/api/predict':   'Predict',
  '/api/geo':       'Geo',
  '/api/graph':     'Graph',
  '/api/counterfeit': 'Currency',
  '/api/ai':        'Scam',
  '/api/admin':     'Admin',
  '/api/complaints':'Citizen'
};

function resolveModule(path) {
  for (const [prefix, mod] of Object.entries(MODULE_MAP)) {
    if (path.startsWith(prefix)) return mod;
  }
  return 'System';
}

function resolveSeverity(statusCode, method) {
  if (statusCode >= 500) return 'critical';
  if (statusCode >= 400) return 'warning';
  if (method === 'DELETE' || (method === 'POST' && statusCode === 201)) return 'info';
  return 'info';
}

const auditLogger = (req, res, next) => {
  const start = Date.now();

  res.on('finish', async () => {
    try {
      const fullPath = req.originalUrl ? req.originalUrl.split('?')[0] : req.path;
      // Skip GET health/metrics/read-only calls for performance
      if (req.method === 'GET' && fullPath.includes('/health')) return;

      const user = req.user ? (req.user.email || req.user.id || 'anonymous') : 'unauthenticated';
      const action = `${req.method} ${fullPath}`;
      const module = resolveModule(fullPath);
      const severity = resolveSeverity(res.statusCode, req.method);
      const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
      const duration = Date.now() - start;

      await AuditLog.create({
        user,
        action,
        module,
        ipAddress,
        timestamp: new Date(),
        severity,
        statusCode: res.statusCode,
        details: duration > 500 ? `Slow request: ${duration}ms` : ''
      });
    } catch (e) {
      // Silent — never block
    }
  });

  next();
};

module.exports = auditLogger;
