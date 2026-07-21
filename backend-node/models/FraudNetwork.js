const mongoose = require('mongoose');

const FraudNetworkSchema = new mongoose.Schema({
  networkId: { type: String, required: true, unique: true },
  nodes: [{
    id: String,
    label: String,
    type: { type: String, enum: ['Account', 'Phone', 'IP', 'Person'] },
    riskLevel: Number
  }],
  edges: [{
    source: String,
    target: String,
    relationship: String,
    weight: Number
  }],
  aiSummary: String,
  threatScore: Number,
  lastUpdated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('FraudNetwork', FraudNetworkSchema);
