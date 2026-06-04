const mongoose = require('mongoose');

const collegeSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        universityId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'University',
            required: true,
        },

        country: {
            type: String,
            trim: true,
        },

        state: {
            type: String,
            trim: true,
        },

        city: {
            type: String,
            trim: true,
        },

        pincode: {
            type: String,
            trim: true,
        },

        address: {
            type: String,
            trim: true,
        },

        contactName: {
            type: String,
            trim: true,
        },

        email: {
            type: String,
            trim: true,
        },

        phone: {
            type: String,
            trim: true,
        },

        logo: {
            type: String,
            trim: true,
            default: '',
        },

        status: {
            type: String,
            enum: ['Active', 'Inactive'],
            default: 'Active',
        },

        deletedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model('College', collegeSchema);