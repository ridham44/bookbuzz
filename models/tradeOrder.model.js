const mongoose = require('mongoose');

const tradeItemSchema = new mongoose.Schema(
    {
        bookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Book',
            required: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
        },
        unitPrice: {
            type: Number,
            required: true,
            min: 0,
        },
        lineTotal: {
            type: Number,
            required: true,
            min: 0,
        },
        itemType: {
            type: String,
            enum: ['buy', 'sell'],
            required: true,
        },
        buybackPercentage: {
            type: Number,
            default: 0,
        },
    },
    { _id: false },
);

const tradeOrderSchema = new mongoose.Schema(
    {
        tradeOrderId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            required: true,
        },
        buyItems: {
            type: [tradeItemSchema],
            default: [],
        },
        sellItems: {
            type: [tradeItemSchema],
            default: [],
        },
        buySubtotal: {
            type: Number,
            default: 0,
            min: 0,
        },
        sellCredit: {
            type: Number,
            default: 0,
            min: 0,
        },
        payableAmount: {
            type: Number,
            default: 0,
            min: 0,
        },
        status: {
            type: String,
            enum: ['Pending', 'Completed', 'Cancelled'],
            default: 'Pending',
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

module.exports = mongoose.model('TradeOrder', tradeOrderSchema);
