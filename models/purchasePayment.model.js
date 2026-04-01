const mongoose = require('mongoose');

const purchasePaymentSchema = new mongoose.Schema(
    {
        purchaseId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Purchase',
            required: true,
        },

        amountPaid: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },

        paymentMethod: {
            type: String,
            enum: ['Cash', 'Card', 'UPI', 'Bank Transfer'],
            default: 'UPI',
        },

        transactionId: {
            type: String,
            trim: true,
            default: '',
        },

        paymentDate: {
            type: Date,
            default: null,
        },

        paymentStatus: {
            type: String,
            enum: ['Pending', 'Success', 'Failed'],
            default: 'Pending',
        },

        deletedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model('PurchasePayment', purchasePaymentSchema);