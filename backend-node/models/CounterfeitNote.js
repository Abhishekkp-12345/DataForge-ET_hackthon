const mongoose = require('mongoose');

const CounterfeitNoteSchema = new mongoose.Schema({
  scanId: { type: String, required: true, unique: true },
  denomination: { type: Number, required: true },
  serialNumber: { type: String },
  uploadImageUrl: { type: String },
  isFake: { type: Boolean, required: true },
  aiConfidence: { type: Number, required: true },
  anomalies: [String],
  scannedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  linkedCase: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
  scannedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CounterfeitNote', CounterfeitNoteSchema);
