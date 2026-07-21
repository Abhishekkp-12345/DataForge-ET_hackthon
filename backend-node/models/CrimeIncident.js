const mongoose = require('mongoose');

const CrimeIncidentSchema = new mongoose.Schema({
  caseId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String },
  crimeType: { 
    type: String, 
    enum: ['cyber', 'ficn', 'arrest', 'scam', 'fraud_ring', 'other'],
    required: true 
  },
  severity: { 
    type: String, 
    enum: ['low', 'medium', 'high', 'critical'],
    required: true 
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  district: { type: String, required: true },
  city: { type: String },
  state: { type: String },
  latitude: { type: Number },
  longitude: { type: Number },
  reportedAt: { type: Date, required: true, default: Date.now },
  status: { 
    type: String, 
    enum: ['open', 'investigating', 'closed', 'resolved'],
    default: 'open'
  },
  source: { type: String },
  assignedOfficer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  relatedCase: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' }
}, { timestamps: true });

// Indexes for Geospatial and quick filtering
CrimeIncidentSchema.index({ location: '2dsphere' });
CrimeIncidentSchema.index({ district: 1 });
CrimeIncidentSchema.index({ city: 1 });
CrimeIncidentSchema.index({ crimeType: 1 });
CrimeIncidentSchema.index({ severity: 1 });
CrimeIncidentSchema.index({ reportedAt: -1 });
CrimeIncidentSchema.index({ status: 1 });

module.exports = mongoose.model('CrimeIncident', CrimeIncidentSchema);
