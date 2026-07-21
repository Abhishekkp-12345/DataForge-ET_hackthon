const mongoose = require('mongoose');

const counterfeitLogSchema = new mongoose.Schema({
  imageUrl: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    default: null
  },
  fileSize: {
    type: Number,
    default: null
  },
  denomination: {
    type: Number,
    required: true,
    index: true
  },
  currencySeries: {
    type: String,
    default: 'Unknown'
  },
  detectedFeatures: {
    type: [String],
    default: []
  },
  missingFeatures: {
    type: [String],
    default: []
  },
  anomalies: {
    type: [String],
    default: []
  },
  confidenceScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
    index: true
  },
  isCounterfeit: {
    type: Boolean,
    required: true,
    index: true
  },
  riskClassification: {
    type: String,
    required: true,
    enum: ['Low', 'Medium', 'High', 'Critical']
  },
  aiSummary: {
    type: String,
    required: true
  },
  recommendedActions: {
    type: [String],
    default: []
  },
  provider: {
    type: String,
    required: true,
    index: true
  },
  processingTime: {
    type: Number,
    default: 0
  },
  analyst: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  rawAIResponse: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('CounterfeitLog', counterfeitLogSchema);
