const mongoose = require('mongoose');

const AIPredictionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  role: { type: String, required: true },
  provider: { type: String, required: true }, // Gemini, OpenAI, Ollama
  model: { type: String, required: true },
  action: { type: String, required: true }, // e.g., 'copilot_rag', 'threat_score'
  confidence: { type: Number, default: 0 },
  inferenceTimeMs: { type: Number, required: true },
  success: { type: Boolean, default: true },
  tokensUsed: { type: Number, default: 0 },
  reasoning: { type: String },
  requestPayload: { type: Object },
  responsePayload: { type: Object },
}, { timestamps: true });

module.exports = mongoose.model('AIPrediction', AIPredictionSchema);
