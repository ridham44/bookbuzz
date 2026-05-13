const mongoose = require('mongoose');

const shipmentSchema = new mongoose.Schema(
    {
        shipmentId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        tradeOrderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'TradeOrder',
            required: true,
        },
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            required: true,
        },
        shippingAddress: {
            fullName: { type: String, trim: true },
            phone: { type: String, trim: true },
            addressLine1: { type: String, trim: true },
            addressLine2: { type: String, trim: true },
            city: { type: String, trim: true },
            state: { type: String, trim: true },
            country: { type: String, trim: true },
            pincode: { type: String, trim: true },
        },
        trackingNumber: {
            type: String,
            trim: true,
            default: '',
        },
        shippingCarrier: {
            type: String,
            enum: ['dhl', 'fedex', 'ups', 'india-post', 'blue-dart', 'other'],
            default: 'other',
        },
        status: {
            type: String,
            enum: ['pending', 'processing', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'returned', 'cancelled'],
            default: 'pending',
        },
        shippedAt: {
            type: Date,
            default: null,
        },
        estimatedDeliveryDate: {
            type: Date,
            default: null,
        },
        actualDeliveryDate: {
            type: Date,
            default: null,
        },
        deliveryProof: {
            type: String,
            trim: true,
            default: '',
        },
        // Tracking events
        trackingEvents: [
            {
                status: {
                    type: String,
                    enum: ['pending', 'processing', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'returned', 'cancelled'],
                    required: true,
                },
                timestamp: {
                    type: Date,
                    default: () => new Date(),
                },
                description: {
                    type: String,
                    trim: true,
                    default: '',
                },
                location: {
                    type: String,
                    trim: true,
                    default: '',
                },
            },
        ],
        // Number of items in this shipment
        itemsCount: {
            type: Number,
            default: 0,
        },
        // Weight and dimensions
        weight: {
            value: { type: Number, default: 0 },
            unit: { type: String, enum: ['kg', 'lb'], default: 'kg' },
        },
        dimensions: {
            length: { type: Number, default: 0 },
            width: { type: Number, default: 0 },
            height: { type: Number, default: 0 },
            unit: { type: String, enum: ['cm', 'inch'], default: 'cm' },
        },
        shippingCost: {
            type: Number,
            default: 0,
            min: 0,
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

module.exports = mongoose.model('Shipment', shipmentSchema);
