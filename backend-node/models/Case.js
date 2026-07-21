const mongoose = require('mongoose');

const CaseSchema = new mongoose.Schema({
  caseId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  status: { type: String, enum: ['Open', 'Investigating', 'Resolved', 'Closed'], default: 'Open' },
  threatLevel: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
  assignedOfficer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  citizen: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  complaints: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' }],
  evidences: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Evidence' }],
  aiSummary: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Case', CaseSchema);
