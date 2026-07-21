const mongoose = require('mongoose');

const FraudNodeSchema = new mongoose.Schema({
  nodeId: { type: String, required: true, unique: true, index: true },
  label: { type: String, required: true },
  type: { 
    type: String, 
    required: true,
    enum: ['scammer', 'mule', 'victim', 'account', 'phone', 'device', 'ip'],
    index: true
  },
  riskScore: { type: Number, default: 0, index: true },
  communityId: { type: String, index: true },
  properties: { type: Object, default: {} },
  relatedCase: { type: String, ref: 'Case' },
  geoIncident: { type: String, ref: 'CrimeIncident' },
}, { timestamps: true });

module.exports = mongoose.model('FraudNode', FraudNodeSchema);
