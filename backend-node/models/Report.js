const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  reportId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  type: { type: String, enum: ['FIR', 'Intelligence', 'Audit', 'Analytics'], required: true },
  content: { type: String, required: true },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  linkedCase: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
  aiGenerated: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Report', ReportSchema);
