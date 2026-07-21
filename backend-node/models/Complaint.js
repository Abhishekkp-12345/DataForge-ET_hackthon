const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema({
  complaintId: { type: String, required: true, unique: true },
  citizen: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, required: true }, // e.g. 'Phishing', 'Digital Arrest'
  description: { type: String, required: true },
  dateOfIncident: { type: Date, required: true },
  financialLoss: { type: Number, default: 0 },
  suspectInfo: {
    phone: String,
    email: String,
    upiId: String,
    bankAccount: String
  },
  aiRiskScore: { type: Number, default: 0 }, // Score from 0-100 assigned by AI triage
  status: { type: String, enum: ['Pending', 'Reviewed', 'Escalated', 'Closed'], default: 'Pending' },
  linkedCase: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Complaint', ComplaintSchema);
