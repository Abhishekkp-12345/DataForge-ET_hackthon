const mongoose = require('mongoose');

const FusionAlertSchema = new mongoose.Schema({
  alertId: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true },
  severity: { 
    type: String, 
    required: true,
    enum: ['critical', 'high', 'medium', 'low'],
    index: true
  },
  confidenceScore: { type: Number, required: true, index: true },
  summary: { type: String },
  status: { 
    type: String, 
    default: 'active',
    enum: ['active', 'escalated', 'resolved'],
    index: true
  },
  sources: [{ type: String }],
  relatedCases: [{ type: String }],
  relatedThreats: [{ type: String }],
  relatedGeoIncidents: [{ type: String }],
  relatedFraudNodes: [{ type: String }],
  relatedCounterfeitScans: [{ type: String }],
  relatedDigitalArrests: [{ type: String }],
  relatedEvidence: [{ type: String }],
  recommendedActions: [{ type: String }],
  provider: { type: String, default: 'Gemini Fusion Engine' },
  analyst: { type: String, default: 'System' }
}, { timestamps: true });

// Create a compound index if necessary
FusionAlertSchema.index({ createdAt: -1 });

module.exports = mongoose.model('FusionAlert', FusionAlertSchema);
