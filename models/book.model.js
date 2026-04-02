const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },

        author: {
            type: String,
            required: true,
        },

        publisherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Publisher',
            required: true,
        },

        publisherName: String,

        isbn: {
            type: String,
            unique: true,
        },

        bookType: {
            type: String,
            enum: ['Old Book', 'New Book'],
            default: 'New Book',
        },

        language: String,

        edition: String,

        originalPrice: Number,
        sellingPrice: Number,

        buybackPercentage: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
        },

        tradeInEnabled: {
            type: Boolean,
            default: false,
        },

        stock: {
            type: Number,
            default: 0,
        },

        coverImage: String,

        status: {
            type: String,
            enum: ['Active', 'Inactive'],
            default: 'Active',
        },

        academicDistribution: [
            {
                branchId: mongoose.Schema.Types.ObjectId,
                branchName: String,

                semesters: [Number],
            },
        ],
        createdAt: {
            type: Date,
            default: Date.now,
        },
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model('Book', bookSchema);
