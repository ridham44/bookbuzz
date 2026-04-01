const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema(
    {
        purchaseOrderId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            required: true,
        },

        customerName: {
            type: String,
            required: true,
            trim: true,
        },

        bookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Book',
            required: true,
        },

        bookTitle: {
            type: String,
            required: true,
            trim: true,
        },

        authorName: {
            type: String,
            trim: true,
            default: '',
        },

        isbnNo: {
            type: String,
            trim: true,
            default: '',
        },

        category: {
            type: String,
            trim: true,
            default: '',
        },

        edition: {
            type: String,
            trim: true,
            default: '',
        },

        language: {
            type: String,
            trim: true,
            default: '',
        },

        stock: {
            type: Number,
            default: 0,
        },

        publisherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Publisher',
            required: true,
        },

        publisherName: {
            type: String,
            required: true,
            trim: true,
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
        },

        pricePerBook: {
            type: Number,
            required: true,
            min: 0,
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0,
        },

        paymentStatus: {
            type: String,
            enum: ['Unpaid', 'Partial', 'Paid'],
            default: 'Unpaid',
        },

        status: {
            type: String,
            enum: ['Pending Shipment', 'Delivered', 'Cancelled'],
            default: 'Pending Shipment',
        },

        orderDate: {
            type: Date,
            default: Date.now,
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

module.exports = mongoose.model('Purchase', purchaseSchema);
