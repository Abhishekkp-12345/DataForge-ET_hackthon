const mongoose = require('mongoose');

const AIProviderStatusSchema = new mongoose.Schema({
  provider: {
    type: String,
    required: true,
    enum: ['Gemini', 'OpenAI', 'OfflineDemo', 'AutoCascade'],
    unique: true
  },
  availability: { type: Number, default: 100 },      // percentage
  averageLatency: { type: Number, default: 0 },       // ms
  successRate: { type: Number, default: 100 },        // percentage
  requestsToday: { type: Number, default: 0 },
  failuresToday: { type: Number, default: 0 },
  fallbackCount: { type: Number, default: 0 },
  lastUsed: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('AIProviderStatus', AIProviderStatusSchema);
