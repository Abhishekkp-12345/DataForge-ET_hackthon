const mongoose = require('mongoose');

const threatLogSchema = new mongoose.Schema({
  inputType: {
    type: String,
    required: true,
    enum: ['IP', 'URL', 'Phone', 'Domain', 'Email']
  },
  inputValue: {
    type: String,
    required: true,
    trim: true
  },
  normalizedValue: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  threatScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  riskLevel: {
    type: String,
    required: true,
    enum: ['Low', 'Medium', 'High', 'Critical']
  },
  category: {
    type: String,
    required: true,
    enum: ['Malware', 'Phishing', 'Scam', 'Safe', 'Unknown']
  },
  confidence: {
    type: Number,
    required: true
  },
  provider: {
    type: String,
    required: true
  },
  analyst: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  scanStatus: {
    type: String,
    enum: ['Completed', 'Failed', 'Pending'],
    default: 'Completed'
  },
  recommendation: {
    type: String
  },
  aiSummary: {
    type: String
  },
  rawAIResponse: {
    type: Object
  },
  metadata: {
    type: Object,
    default: {}
  }
}, {
  timestamps: true
});

// Indexes for fast querying, filtering, and sorting
threatLogSchema.index({ inputValue: 1 });
threatLogSchema.index({ inputType: 1 });
threatLogSchema.index({ createdAt: -1 });
threatLogSchema.index({ threatScore: -1 });
threatLogSchema.index({ riskLevel: 1 });

// Text index for search
threatLogSchema.index({
  inputValue: 'text',
  aiSummary: 'text',
  recommendation: 'text'
});

module.exports = mongoose.model('ThreatLog', threatLogSchema);
