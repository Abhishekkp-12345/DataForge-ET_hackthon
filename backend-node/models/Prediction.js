const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  runDate: { type: Date, default: Date.now, index: true },
  horizon: { type: String, enum: ['24h', '7d', '30d'], required: true, index: true },
  forecastData: {
    labels: [String],
    actual: [Number],
    predict: [Number]
  },
  hotspots: [{
    name: String,
    type: { type: String }, // e.g. 'Cybercrime'
    prob: Number,
    level: String, // 'critical', 'high', 'medium'
    change: String // '+8%', '-2%'
  }],
  metrics: {
    modelName: String,
    rmse: Number,
    mae: Number,
    mape: Number,
    r2: Number,
    trainingSet: String,
    lastRetrained: Date,
    nextRetrain: Date,
    accuracyTrend: [Number],
    recallTrend: [Number],
    trendLabels: [String]
  },
  interventions: [{
    icon: String,
    title: String,
    desc: String,
    impact: String,
    effort: String,
    confidence: String
  }],
  patrolZones: [{
    icon: String,
    zone: String,
    detail: String,
    priority: String // 'high', 'medium', 'low'
  }],
  featureImportance: {
    labels: [String],
    scores: [Number]
  },
  createdAt: { type: Date, default: Date.now }
});

predictionSchema.index({ runDate: -1, horizon: 1 });

module.exports = mongoose.model('Prediction', predictionSchema);
