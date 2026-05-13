const mongoose = require('mongoose');

const paymentMethodSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            required: true,
        },
        // Bank Details
        bankName: {
            type: String,
            trim: true,
            default: '',
        },
        accountHolderName: {
            type: String,
            trim: true,
            default: '',
        },
        accountNumber: {
            type: String,
            trim: true,
            default: '',
        },
        ifscCode: {
            type: String,
            trim: true,
            uppercase: true,
            default: '',
        },
        accountType: {
            type: String,
            enum: ['savings', 'current', ''],
            default: '',
        },
        bankVerified: {
            type: Boolean,
            default: false,
        },
        bankVerifiedAt: {
            type: Date,
            default: null,
        },
        // UPI Details
        upiId: {
            type: String,
            trim: true,
            lowercase: true,
            default: '',
        },
        upiVerified: {
            type: Boolean,
            default: false,
        },
        upiVerifiedAt: {
            type: Date,
            default: null,
        },
        // Payment Preference
        preferredPaymentMethod: {
            type: String,
            enum: ['bank', 'upi', 'none'],
            default: 'none',
        },
        // Payment Status
        isActive: {
            type: Boolean,
            default: false,
        },
        // Additional Details
        panNumber: {
            type: String,
            trim: true,
            uppercase: true,
            default: '',
        },
        bankDocument: {
            type: String,
            trim: true,
            default: '',
        },
        documentType: {
            type: String,
            enum: ['passbook', 'cheque', 'statement', 'none'],
            default: 'none',
        },
        notes: {
            type: String,
            trim: true,
            default: '',
        },
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true },
);

// Index for quick lookup
paymentMethodSchema.index({ studentId: 1, deletedAt: 1 });

module.exports = mongoose.model('PaymentMethod', paymentMethodSchema);
