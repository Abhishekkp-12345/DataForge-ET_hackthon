const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
  user: { type: String, required: true },
  action: { type: String, required: true },
  module: {
    type: String,
    enum: ['Auth', 'Cases', 'Threat', 'Fusion', 'Predict', 'Geo', 'Graph', 'Currency', 'Scam', 'Admin', 'Citizen', 'Copilot', 'System'],
    default: 'System'
  },
  ipAddress: { type: String, default: 'unknown' },
  timestamp: { type: Date, default: Date.now, index: true },
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical'],
    default: 'info',
    index: true
  },
  details: { type: String, default: '' },
  statusCode: { type: Number, default: 200 }
}, { timestamps: false });

AuditLogSchema.index({ module: 1 });
AuditLogSchema.index({ user: 1 });
AuditLogSchema.index({ timestamp: -1 });

module.exports = mongoose.model('AuditLog', AuditLogSchema);
