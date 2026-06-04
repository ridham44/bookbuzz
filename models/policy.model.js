const mongoose = require('mongoose');

const policySchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['privacy_policy', 'terms_conditions', 'shipping_policy', 'return_policy'],
    required: true
  },
  target: {
    type: String,
    enum: ['user', 'admin', 'vendor'],
    required: true,
    default: 'user'
  },
  content: {
    type: String,
    required: true
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  }
}, { timestamps: true });

// Ensure unique combination of type and target so there's only one policy per type per target
policySchema.index({ type: 1, target: 1 }, { unique: true });

module.exports = mongoose.model('Policy', policySchema);
