const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Wallet name is required'],
      trim: true,
      maxlength: 50,
    },
    type: {
      type: String,
      enum: ['bank', 'upi', 'credit_card', 'cash'],
      required: [true, 'Wallet type is required'],
    },
    balance: {
      type: Number,
      default: 0,
      min: 0,
    },
    icon: {
      type: String,
      default: '💳',
    },
    color: {
      type: String,
      default: '#10B981',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

walletSchema.index({ user: 1 });
walletSchema.index({ user: 1, type: 1 });

module.exports = mongoose.model('Wallet', walletSchema);
