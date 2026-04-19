// Investment Mongoose Model
const mongoose = require('mongoose');

const investmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['real_estate', 'gold'],
    required: true
  },
  inputs: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  predictedPrice: {
    type: Number,
    required: true
  },
  growthRate: { type: Number },
  recommendation: {
    type: String,
    enum: ['buy', 'wait', 'sell'],
    required: true
  },
  score: { type: Number },
  // NEW: whether user has actually invested or just analyzed
  investmentStatus: {
    type: String,
    enum: ['invested', 'analyzed'],
    default: 'analyzed'
  },
  investmentNumber: { type: String }, // optional reference number user provides
  savedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Investment', investmentSchema);
