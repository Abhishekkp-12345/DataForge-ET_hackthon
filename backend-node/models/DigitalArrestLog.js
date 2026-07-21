const mongoose = require('mongoose');

const digitalArrestLogSchema = new mongoose.Schema({
  mediaUrl: {
    type: String,
    default: null
  },
  fileType: {
    type: String,
    default: null
  },
  fileName: {
    type: String,
    default: null
  },
  fileSize: {
    type: Number,
    default: null
  },
  transcript: {
    type: String,
    required: true
  },
  callerNumber: {
    type: String,
    index: true,
    default: null
  },
  claimedIdentity: {
    type: String,
    default: null
  },
  duration: {
    type: Number,
    default: 0
  },
  language: {
    type: String,
    default: 'en'
  },
  detectedEntities: {
    type: [String],
    default: []
  },
  riskScore: {
    type: Number,
    required: true,
    index: true,
    min: 0,
    max: 100
  },
  riskClassification: {
    type: String,
    required: true,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    index: true
  },
  confidence: {
    type: Number,
    required: true
  },
  isScam: {
    type: Boolean,
    required: true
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

module.exports = mongoose.model('DigitalArrestLog', digitalArrestLogSchema);
