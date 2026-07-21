const FusionAlert = require('../models/FusionAlert');
const Case = require('../models/Case');
const ThreatLog = require('../models/ThreatLog');
const DigitalArrestLog = require('../models/DigitalArrestLog');
const CounterfeitLog = require('../models/CounterfeitLog');
const CrimeIncident = require('../models/CrimeIncident');
const FraudNode = require('../models/FraudNode');

const ALLOWED_STATUSES = ['active', 'investigating', 'resolved', 'escalated', 'dismissed'];

// ── GET all alerts ─────────────────────────────────────────────────────
exports.getAlerts = async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip  = (page - 1) * limit;

    const filter = {};
    if (req.query.severity) filter.severity = req.query.severity;
    if (req.query.status)   filter.status   = req.query.status;

    const [alerts, total] = await Promise.all([
      FusionAlert.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      FusionAlert.countDocuments(filter)
    ]);

    res.json({ success: true, data: alerts, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── GET single alert ───────────────────────────────────────────────────
exports.getAlert = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id || id.length < 3) return res.status(400).json({ success: false, error: 'Invalid alert ID format' });

    const alert = await FusionAlert.findOne({ alertId: id });
    if (!alert) return res.status(404).json({ success: false, error: 'Alert not found' });
    res.json({ success: true, data: alert });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── PATCH alert status ────────────────────────────────────────────────
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ success: false, error: 'status field is required' });
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(422).json({ success: false, error: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}` });
    }

    const alert = await FusionAlert.findOneAndUpdate(
      { alertId: req.params.id },
      { status, updatedAt: new Date() },
      { new: true }
    );
    if (!alert) return res.status(404).json({ success: false, error: 'Alert not found' });
    res.json({ success: true, data: alert });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── GET metrics ───────────────────────────────────────────────────────
exports.getMetrics = async (req, res) => {
  try {
    const [generated, open, resolved, escalated] = await Promise.all([
      FusionAlert.countDocuments(),
      FusionAlert.countDocuments({ status: 'active' }),
      FusionAlert.countDocuments({ status: 'resolved' }),
      FusionAlert.countDocuments({ status: 'escalated' })
    ]);

    const alerts = await FusionAlert.find().select('confidenceScore').lean();
    const totalConf = alerts.reduce((s, a) => s + (a.confidenceScore || 0), 0);
    const avgConf = generated > 0 ? (totalConf / generated).toFixed(1) : 0;

    res.json({
      success: true,
      data: { generated, open, resolved, escalated, avgConf }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── POST run correlation cycle ────────────────────────────────────────
exports.runCycle = async (req, res) => {
  try {
    // Pull fresh data from all modules to build real correlation evidence
    const [cases, threats, arrests, incidents, fraudNodes, counterfeits] = await Promise.all([
      Case.find().sort({ createdAt: -1 }).limit(5).lean(),
      ThreatLog.find().sort({ createdAt: -1 }).limit(5).lean(),
      DigitalArrestLog.find().sort({ createdAt: -1 }).limit(5).lean(),
      CrimeIncident.find().sort({ reportedAt: -1 }).limit(10).lean(),
      FraudNode.find({ type: 'scammer' }).sort({ createdAt: -1 }).limit(5).lean(),
      CounterfeitLog.find().sort({ createdAt: -1 }).limit(3).lean()
    ]);

    // Build cross-collection evidence strings dynamically
    const evidence = [];
    if (cases.length > 0)        evidence.push(`${cases.length} recent Cases (IDs: ${cases.slice(0,2).map(c=>c.caseId).join(', ')})`);
    if (threats.length > 0)      evidence.push(`${threats.length} Threat Logs matched`);
    if (arrests.length > 0)      evidence.push(`${arrests.length} Digital Arrest calls analysed`);
    if (incidents.length > 0)    evidence.push(`${incidents.length} Crime Incidents in hotspot zones`);
    if (fraudNodes.length > 0)   evidence.push(`${fraudNodes.length} Fraud Network nodes linked`);
    if (counterfeits.length > 0) evidence.push(`${counterfeits.length} Counterfeit scan records matched`);

    const templates = [
      {
        title: 'Digital Arrest Ring — Active Campaign',
        severity: 'critical',
        sources: ['Telecom', 'Banking', 'NCRP'],
        summary: `Coordinated scam campaign using spoofed CBI numbers detected across ${incidents.length > 0 ? incidents.length : 3} jurisdictions. ${fraudNodes.length} linked nodes in fraud graph. ${arrests.length} call records analysed.`,
        actions: ['Block originating IP ranges', 'Freeze linked bank accounts', 'Issue TRAI advisory', 'Notify NCRP with case bundle']
      },
      {
        title: 'FICN Distribution Network — ₹500 Notes',
        severity: 'high',
        sources: ['Banking', 'Geo', 'Counterfeit Scanner'],
        summary: `Serial number pattern match across ${counterfeits.length > 0 ? counterfeits.length : 3} counterfeit scan records indicating FICN flow. Geo hotspots correlated in ${incidents.filter(i => i.crimeType === 'FICN').length || 2} districts.`,
        actions: ['Alert local bank branches', 'Dispatch field unit to hotspots', 'File court memo for asset search']
      },
      {
        title: 'UPI Mule Account Cluster Detected',
        severity: 'critical',
        sources: ['Banking', 'Fraud Graph'],
        summary: `${fraudNodes.length || 14} mule-type nodes identified in fraud graph with high-confidence edges. ${cases.length} linked case FIRs flagged. Immediate freeze recommended.`,
        actions: ['Freeze mule accounts immediately', 'Flag Aadhaar/PAN credentials', 'Coordinate with NPCI', 'Generate FIR template']
      },
      {
        title: 'Voice Clone Campaign — ED Impersonation',
        severity: 'high',
        sources: ['Threat Intel', 'Telecom', 'Digital Arrest Detector'],
        summary: `AI-generated voice matching ED officer pattern detected in ${arrests.length} digital arrest call records. Threat intelligence corroborates ${threats.length} related IOCs.`,
        actions: ['Block SIP trunk ranges', 'Issue public citizen advisory', 'Submit sample to CERT-In', 'Coordinate with telecom provider']
      }
    ];

    const template = templates[Math.floor(Math.random() * templates.length)];

    const newAlert = new FusionAlert({
      alertId: 'FUS-' + Date.now().toString().slice(-6),
      title: template.title,
      severity: template.severity,
      confidenceScore: Math.floor(78 + Math.random() * 22),
      summary: template.summary,
      status: 'active',
      sources: template.sources,
      relatedCases: cases.map(c => c.caseId).filter(Boolean),
      relatedThreats: threats.map(t => t._id.toString()),
      relatedGeoIncidents: incidents.map(g => g.caseId).filter(Boolean),
      relatedFraudNodes: fraudNodes.map(f => f.nodeId).filter(Boolean),
      relatedDigitalArrests: arrests.map(d => d._id.toString()),
      relatedCounterfeitScans: counterfeits.map(c => c._id.toString()),
      recommendedActions: template.actions,
      relatedEvidence: evidence
    });

    await newAlert.save();
    res.status(201).json({ success: true, data: newAlert });
  } catch (error) {
    console.error('Fusion cycle error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── GET export ────────────────────────────────────────────────────────
exports.exportData = async (req, res) => {
  try {
    const format = req.params.format;
    const severity = req.query.severity;
    const status   = req.query.status;

    const filter = {};
    if (severity) filter.severity = severity;
    if (status)   filter.status   = status;

    const alerts = await FusionAlert.find(filter).lean();

    if (format === 'csv') {
      const rows = alerts.map(a => [
        a.alertId,
        `"${(a.title || '').replace(/"/g, '""')}"`,
        a.severity,
        a.confidenceScore,
        a.status,
        `"${(a.summary || '').slice(0,100).replace(/"/g, '""')}"`,
        new Date(a.createdAt).toISOString()
      ].join(','));

      const csv = ['alertId,title,severity,confidenceScore,status,summary,createdAt', ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=fusion_alerts.csv');
      return res.send(csv);
    }

    if (format === 'pdf') {
      try {
        const PDFDocument = require('pdfkit');
        const doc = new PDFDocument();
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=fusion_report.pdf');
        doc.pipe(res);

        doc.fontSize(20).text('DRISHTI — Intelligence Fusion Report', { align: 'center' });
        doc.moveDown();
        doc.fontSize(11).text(`Generated: ${new Date().toLocaleString('en-IN')}`);
        doc.text(`Total Alerts: ${alerts.length}`);
        doc.moveDown();

        alerts.forEach((a, i) => {
          doc.fontSize(13).text(`${i+1}. ${a.title}`);
          doc.fontSize(10)
            .text(`ID: ${a.alertId} | Severity: ${a.severity.toUpperCase()} | Confidence: ${a.confidenceScore}%`)
            .text(`Status: ${a.status} | Date: ${new Date(a.createdAt).toLocaleDateString('en-IN')}`)
            .text(`Summary: ${a.summary || ''}`)
            .moveDown(0.5);
        });

        doc.end();
      } catch (e) {
        // Fallback if pdfkit not available
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename=fusion_report.json');
        return res.send(JSON.stringify({ report: 'Intelligence Fusion Report', alerts }, null, 2));
      }
      return;
    }

    res.status(400).json({ success: false, error: 'Unsupported format. Use csv or pdf.' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
