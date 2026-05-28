const mongoose = require('mongoose');

const tradeItemSchema = new mongoose.Schema(
    {
        bookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Book',
            required: true,
        },
        bundleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'StudentBookBundle',
            default: null,
        },
        bookSource: {
            type: String,
            enum: ['book', 'student-book', 'bundle'],
            default: 'book',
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
        bundleBooks: {
            type: [
                {
                    bookId: {
                        type: mongoose.Schema.Types.ObjectId,
                        ref: 'Book',
                    },
                    title: {
                        type: String,
                        trim: true,
                    },
                    author: {
                        type: String,
                        trim: true,
                    },
                    sellingPrice: {
                        type: Number,
                        default: 0,
                    },
                    stock: {
                        type: Number,
                        default: 0,
                    },
                },
            ],
            default: undefined,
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
        tradeInCredit: {
            type: Number,
            default: 0,
            min: 0,
        },
        exchangeCredit: {
            type: Number,
            default: 0,
            min: 0,
        },
        exchangeStatus: {
            type: String,
            enum: ['not_required', 'pending_review', 'approved', 'rejected', 'paid'],
            default: 'not_required',
        },
        exchangeReviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin',
            default: null,
        },
        exchangeReviewedAt: {
            type: Date,
            default: null,
        },
        exchangeReviewNote: {
            type: String,
            trim: true,
            default: '',
        },
        exchangeApprovedAmount: {
            type: Number,
            default: 0,
            min: 0,
        },
        exchangePaidAmount: {
            type: Number,
            default: 0,
            min: 0,
        },
        exchangePaidAt: {
            type: Date,
            default: null,
        },
        exchangePaymentReference: {
            type: String,
            trim: true,
            default: '',
        },
        paymentMethod: {
            type: String,
            enum: ['none', 'razorpay'],
            default: 'none',
        },
        paymentStatus: {
            type: String,
            enum: ['unpaid', 'pending', 'paid', 'failed'],
            default: 'unpaid',
        },
        paymentAmount: {
            type: Number,
            default: 0,
            min: 0,
        },
        razorpayOrderId: {
            type: String,
            trim: true,
            default: '',
        },
        razorpayPaymentId: {
            type: String,
            trim: true,
            default: '',
        },
        razorpaySignature: {
            type: String,
            trim: true,
            default: '',
        },
        paymentCapturedAt: {
            type: Date,
            default: null,
        },
        payableAmount: {
            type: Number,
            default: 0,
            min: 0,
        },
        shippingCharge: {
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
        addressId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Address',
            default: null,
        },
        shippingAddress: {
            fullName: { type: String, trim: true },
            phone: { type: String, trim: true },
            label: { type: String, trim: true },
            addressLine1: { type: String, trim: true },
            addressLine2: { type: String, trim: true },
            city: { type: String, trim: true },
            state: { type: String, trim: true },
            country: { type: String, trim: true },
            pincode: { type: String, trim: true },
        },
        // Shipping Status Management
        shippingStatus: {
            type: String,
            enum: ['pending', 'processing', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'],
            default: 'pending',
        },
        trackingNumber: {
            type: String,
            trim: true,
            default: '',
        },
        shippingCarrier: {
            type: String,
            trim: true,
            default: '',
        },
        estimatedDeliveryDate: {
            type: Date,
            default: null,
        },
        actualDeliveryDate: {
            type: Date,
            default: null,
        },
        shippedAt: {
            type: Date,
            default: null,
        },
        // Shipping History/Timeline
        shippingTimeline: [
            {
                status: {
                    type: String,
                    enum: ['pending', 'processing', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'],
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
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model('TradeOrder', tradeOrderSchema);
