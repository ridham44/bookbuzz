const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
    {
        itemType: {
            type: String,
            enum: ['buy', 'sell'],
            default: 'buy',
        },
        bookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Book',
            required: true,
        },
        bookSource: {
            type: String,
            enum: ['book', 'student-book', 'bundle'],
            default: 'book',
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
            default: 1,
        },
        priceSnapshot: {
            type: Number,
            default: 0,
        },
        buybackPercentageSnapshot: {
            type: Number,
            default: 0,
        },
    },
    { _id: false },
);

const cartSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            required: true,
            unique: true,
        },
        items: {
            type: [cartItemSchema],
            default: [],
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model('Cart', cartSchema);
