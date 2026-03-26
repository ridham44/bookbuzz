const mongoose = require('mongoose');

const universitySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        country: {
            type: String,
            required: true,
        },

        state: {
            type: String,
            required: true,
        },

        city: {
            type: String,
            required: true,
        },

        pincode: {
            type: String,
        },

        status: {
            type: String,
            enum: ['Active', 'Inactive', 'Pending'],
            default: 'Pending',
        },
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

module.exports = mongoose.model('University', universitySchema);
