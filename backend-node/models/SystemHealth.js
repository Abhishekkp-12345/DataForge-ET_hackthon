const mongoose = require('mongoose');

const SystemHealthSchema = new mongoose.Schema({
  component: {
    type: String,
    required: true,
    enum: ['API', 'MongoDB', 'GeminiAI', 'OfflineAI', 'FusionEngine', 'PredictiveEngine', 'GeoEngine', 'GraphEngine', 'Auth'],
    index: true
  },
  status: {
    type: String,
    enum: ['healthy', 'degraded', 'down'],
    default: 'healthy'
  },
  responseTime: { type: Number, default: 0 },   // ms
  uptime: { type: Number, default: 100 },         // percentage
  lastHeartbeat: { type: Date, default: Date.now },
  errorCount: { type: Number, default: 0 },
  warningCount: { type: Number, default: 0 },
  details: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('SystemHealth', SystemHealthSchema);
