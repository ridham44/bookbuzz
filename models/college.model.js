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

        country: String,
        state: String,
        city: String,
        pincode: String,

        address: {
            type: String,
            trim: true,
        },

       
        contactName: String,
        email: String,
        phone: String,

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
