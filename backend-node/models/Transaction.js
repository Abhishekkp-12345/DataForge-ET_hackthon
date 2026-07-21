const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  txId: { type: String, required: true, unique: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  senderAccount: { type: String, required: true },
  receiverAccount: { type: String, required: true },
  timestamp: { type: Date, required: true },
  status: { type: String, enum: ['Completed', 'Pending', 'Failed', 'Frozen'], default: 'Completed' },
  riskScore: { type: Number, default: 0 },
  linkedCase: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' }
});

module.exports = mongoose.model('Transaction', TransactionSchema);
