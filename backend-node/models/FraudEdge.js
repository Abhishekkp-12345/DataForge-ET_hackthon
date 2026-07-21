const mongoose = require('mongoose');

const FraudEdgeSchema = new mongoose.Schema({
  source: { type: String, required: true, index: true },
  target: { type: String, required: true, index: true },
  relationType: { type: String, required: true, index: true },
  strength: { type: Number, default: 1 },
  transactionAmount: { type: Number, default: 0 },
  timestamp: { type: Date, default: Date.now, index: true },
  properties: { type: Object, default: {} }
}, { timestamps: true });

module.exports = mongoose.model('FraudEdge', FraudEdgeSchema);
