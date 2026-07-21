const mongoose = require('mongoose');

const CrimeHotspotSchema = new mongoose.Schema({
  hotspotId: { type: String, required: true, unique: true },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    city: String,
    state: String
  },
  crimeType: { type: String, required: true },
  intensityScore: { type: Number, default: 0 }, // 0-100
  recentIncidents: { type: Number, default: 0 },
  aiTrendPrediction: String,
  lastUpdated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CrimeHotspot', CrimeHotspotSchema);
