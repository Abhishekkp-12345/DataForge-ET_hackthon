const mongoose = require('mongoose');

const EvidenceSchema = new mongoose.Schema({
  evidenceId: { type: String, required: true, unique: true },
  caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fileUrl: { type: String, required: true }, // Path to file on server or S3
  fileType: { type: String, required: true }, // e.g., 'image/png', 'audio/wav', 'application/pdf'
  fileHash: { type: String, required: true }, // SHA-256 for chain of custody
  aiAnalysis: {
    isProcessed: { type: Boolean, default: false },
    extractedText: String,
    confidenceScore: Number,
    tags: [String],
    provider: String
  },
  uploadedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Evidence', EvidenceSchema);
