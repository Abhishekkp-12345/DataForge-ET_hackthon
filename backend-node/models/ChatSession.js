const mongoose = require('mongoose');

const ChatMessageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

const ChatSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  sessionId: { type: String, required: true, unique: true },
  messages: [ChatMessageSchema],
  caseSummary: { type: String, default: "" },
  riskLevel: { type: String, enum: ['Unknown', 'Low', 'Medium', 'High', 'Critical'], default: 'Unknown' },
  caseStatus: { type: String, enum: ['Open', 'Investigating', 'Escalated', 'Closed'], default: 'Open' },
  entities: {
    Person: [String],
    Organization: [String],
    Amount: [Number],
    Phone: [String],
    UPI: [String],
    Bank: [String],
    URL: [String],
    QR: [Boolean],
    Date: [String],
    Time: [String],
    Threat: [String],
    Documents: [String],
    ComplaintStatus: [String]
  }
}, { timestamps: true });

module.exports = mongoose.model('ChatSession', ChatSessionSchema);
