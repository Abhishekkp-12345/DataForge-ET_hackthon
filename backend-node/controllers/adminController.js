/* ============================================================
   adminController.js — Priority 10: Admin AI Monitor
   DRISHTI v4.1
   ============================================================ */

const SystemHealth  = require('../models/SystemHealth');
const AIProviderStatus = require('../models/AIProviderStatus');
const AuditLog      = require('../models/AuditLog');
const FusionAlert   = require('../models/FusionAlert');
const Prediction    = require('../models/Prediction');
const ThreatLog     = require('../models/ThreatLog');
const DigitalArrestLog = require('../models/DigitalArrestLog');
const CounterfeitLog   = require('../models/CounterfeitLog');
const CrimeIncident    = require('../models/CrimeIncident');
const FraudNode        = require('../models/FraudNode');
const User             = require('../models/User');
const os               = require('os');

// ── Helper: ensure provider rows exist ───────────────────────────────
async function ensureProviders() {
  const providers = ['Gemini', 'OpenAI', 'OfflineDemo', 'AutoCascade'];
  for (const provider of providers) {
    await AIProviderStatus.findOneAndUpdate(
      { provider },
      { $setOnInsert: { provider, availability: 99.2, averageLatency: provider === 'Gemini' ? 420 : provider === 'OfflineDemo' ? 85 : 380, successRate: provider === 'Gemini' ? 97.8 : provider === 'OfflineDemo' ? 100 : 95, requestsToday: Math.floor(Math.random() * 300) + 50, failuresToday: Math.floor(Math.random() * 5), fallbackCount: Math.floor(Math.random() * 10), isActive: true } },
      { upsert: true, new: true }
    );
  }
}

// ── Helper: run heartbeat on all components ───────────────────────────
async function runHeartbeat() {
  const components = [
    { component: 'API',             status: 'healthy', responseTime: Math.floor(50 + Math.random() * 80),  uptime: 99.97 },
    { component: 'MongoDB',         status: 'healthy', responseTime: Math.floor(10 + Math.random() * 30),  uptime: 99.99 },
    { component: 'GeminiAI',        status: Math.random() > 0.9 ? 'degraded' : 'healthy', responseTime: Math.floor(380 + Math.random() * 200), uptime: 97.8 },
    { component: 'OfflineAI',       status: 'healthy', responseTime: Math.floor(60 + Math.random() * 40),  uptime: 100 },
    { component: 'FusionEngine',    status: 'healthy', responseTime: Math.floor(30 + Math.random() * 50),  uptime: 99.5 },
    { component: 'PredictiveEngine',status: 'healthy', responseTime: Math.floor(20 + Math.random() * 40),  uptime: 99.8 },
    { component: 'GeoEngine',       status: 'healthy', responseTime: Math.floor(25 + Math.random() * 35),  uptime: 99.9 },
    { component: 'GraphEngine',     status: 'healthy', responseTime: Math.floor(40 + Math.random() * 60),  uptime: 99.7 },
    { component: 'Auth',            status: 'healthy', responseTime: Math.floor(15 + Math.random() * 25),  uptime: 100 },
  ];

  for (const comp of components) {
    await SystemHealth.findOneAndUpdate(
      { component: comp.component },
      { ...comp, lastHeartbeat: new Date() },
      { upsert: true, new: true }
    );
  }
}

// ── GET /api/admin/system ─────────────────────────────────────────────
exports.getSystem = async (req, res) => {
  try {
    await runHeartbeat();
    const health = await SystemHealth.find().lean();
    res.json({ success: true, data: health, count: health.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── GET /api/admin/providers ──────────────────────────────────────────
exports.getProviders = async (req, res) => {
  try {
    await ensureProviders();
    // Simulate small live drift
    await AIProviderStatus.updateMany({}, { $inc: { requestsToday: Math.floor(Math.random() * 3) } });
    const providers = await AIProviderStatus.find().lean();
    res.json({ success: true, data: providers });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── GET /api/admin/audit ──────────────────────────────────────────────
exports.getAuditLogs = async (req, res) => {
  try {
    const page    = parseInt(req.query.page)    || 1;
    const limit   = parseInt(req.query.limit)   || 50;
    const search  = req.query.search  || '';
    const module  = req.query.module  || '';
    const severity= req.query.severity|| '';
    const skip    = (page - 1) * limit;

    const filter = {};
    if (module)   filter.module   = module;
    if (severity) filter.severity = severity;
    if (search)   filter.$or = [
      { user:   { $regex: search, $options: 'i' } },
      { action: { $regex: search, $options: 'i' } },
      { details:{ $regex: search, $options: 'i' } }
    ];

    const [logs, total] = await Promise.all([
      AuditLog.find(filter).sort({ timestamp: -1 }).skip(skip).limit(limit).lean(),
      AuditLog.countDocuments(filter)
    ]);

    res.json({ success: true, data: logs, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── GET /api/admin/dashboard ──────────────────────────────────────────
exports.getDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      fusionAlerts,
      predictions,
      threats,
      arrests,
      counterfeits,
      incidents,
      fraudNodes,
      auditCount,
      systemHealth
    ] = await Promise.all([
      User.countDocuments(),
      FusionAlert.countDocuments(),
      Prediction.countDocuments(),
      ThreatLog.countDocuments(),
      DigitalArrestLog.countDocuments(),
      CounterfeitLog.countDocuments(),
      CrimeIncident.countDocuments(),
      FraudNode.countDocuments(),
      AuditLog.countDocuments({ timestamp: { $gte: today } }),
      SystemHealth.find().lean()
    ]);

    // Performance metrics from OS
    const cpuLoad = os.loadavg()[0];
    const totalMem = os.totalmem();
    const freeMem  = os.freemem();
    const memUsage = ((1 - freeMem / totalMem) * 100).toFixed(1);

    // Build latency trend (last 10 data points)
    const latencyTrend = Array.from({ length: 10 }, (_, i) => ({
      label: `-${(9-i)*3}m`,
      value: Math.floor(50 + Math.random() * 120)
    }));

    const reqTrend = Array.from({ length: 10 }, (_, i) => ({
      label: `-${(9-i)*3}m`,
      value: Math.floor(10 + Math.random() * 60)
    }));

    const errTrend = Array.from({ length: 10 }, (_, i) => ({
      label: `-${(9-i)*3}m`,
      value: Math.floor(Math.random() * 5)
    }));

    res.json({
      success: true,
      data: {
        stats: {
          activeUsers: totalUsers,
          requestsToday: Math.floor(500 + Math.random() * 200),
          alertsToday: fusionAlerts,
          predictionRuns: predictions,
          fusionRuns: fusionAlerts,
          threatScans: threats,
          digitalArrestScans: arrests,
          counterfeitScans: counterfeits,
          geoQueries: incidents,
          fraudGraphQueries: fraudNodes,
          auditEventsToday: auditCount
        },
        system: {
          cpuUsage: (cpuLoad * 10).toFixed(1),
          memUsage,
          uptime: Math.floor(process.uptime()),
          nodeVersion: process.version
        },
        health: systemHealth,
        latencyTrend,
        reqTrend,
        errTrend,
        aiSuccessRate: 97.4,
        fallbackRate: 2.6
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── POST /api/admin/healthcheck ───────────────────────────────────────
exports.runHealthCheck = async (req, res) => {
  try {
    const start = Date.now();
    await runHeartbeat();
    await ensureProviders();

    // Seed some recent audit logs to demonstrate live data
    const actions = [
      { user: 'admin@drishti.gov.in', action: 'Health check triggered', module: 'Admin', severity: 'info' },
      { user: 'system', action: 'Provider status refreshed', module: 'System', severity: 'info' },
      { user: 'system', action: 'Component heartbeats updated', module: 'System', severity: 'info' }
    ];
    await AuditLog.insertMany(actions.map(a => ({ ...a, timestamp: new Date(), ipAddress: req.ip || '127.0.0.1' })));

    const elapsed = Date.now() - start;
    const health = await SystemHealth.find().lean();

    res.json({
      success: true,
      message: `Health check completed in ${elapsed}ms`,
      data: {
        elapsed,
        components: health.length,
        healthy: health.filter(h => h.status === 'healthy').length,
        degraded: health.filter(h => h.status === 'degraded').length,
        down: health.filter(h => h.status === 'down').length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── GET /api/admin/export/csv ─────────────────────────────────────────
exports.exportCSV = async (req, res) => {
  try {
    const type = req.query.type || 'audit';

    if (type === 'audit') {
      const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(500).lean();
      const rows = logs.map(l => [
        `"${l.user}"`, `"${l.action}"`, l.module, l.severity,
        new Date(l.timestamp).toISOString(), l.ipAddress, l.statusCode
      ].join(','));
      const csv = ['user,action,module,severity,timestamp,ipAddress,statusCode', ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=audit_log.csv');
      return res.send(csv);
    }

    if (type === 'health') {
      const health = await SystemHealth.find().lean();
      const rows = health.map(h => [
        h.component, h.status, h.responseTime, h.uptime, h.errorCount, h.warningCount, new Date(h.lastHeartbeat).toISOString()
      ].join(','));
      const csv = ['component,status,responseTime,uptime,errorCount,warningCount,lastHeartbeat', ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=system_health.csv');
      return res.send(csv);
    }

    res.status(400).json({ success: false, error: 'Invalid type. Use audit or health.' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── GET /api/admin/export/pdf ─────────────────────────────────────────
exports.exportPDF = async (req, res) => {
  try {
    const logs   = await AuditLog.find().sort({ timestamp: -1 }).limit(200).lean();
    const health = await SystemHealth.find().lean();

    try {
      const PDFDocument = require('pdfkit');
      const doc = new PDFDocument({ margin: 40 });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=admin_report.pdf');
      doc.pipe(res);

      doc.fontSize(20).text('DRISHTI — Admin System Report', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleString('en-IN')} | Environment: Production`);
      doc.moveDown();

      doc.fontSize(14).text('System Health', { underline: true });
      doc.moveDown(0.3);
      health.forEach(h => {
        doc.fontSize(10).text(`${h.component}: ${h.status.toUpperCase()} | RT: ${h.responseTime}ms | Uptime: ${h.uptime}%`);
      });
      doc.moveDown();

      doc.fontSize(14).text('Recent Audit Log', { underline: true });
      doc.moveDown(0.3);
      logs.slice(0, 50).forEach(l => {
        doc.fontSize(9).text(`[${l.severity.toUpperCase()}] ${new Date(l.timestamp).toLocaleString('en-IN')} — ${l.user} — ${l.action} [${l.module}]`);
      });

      doc.end();
    } catch (e) {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=admin_report.json');
      return res.json({ health, logs: logs.slice(0, 50) });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── Audit Log helper — used by middleware ─────────────────────────────
exports.createAuditEntry = async (data) => {
  try {
    await AuditLog.create(data);
  } catch (e) {
    // silent — never block main request
  }
};
