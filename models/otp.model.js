const mongoose = require('mongoose');

const studentOtpSchema = new mongoose.Schema(
    {
        phone: {
            type: String,
            required: true,
            trim: true,
            index: true,
        },

        type: {
            type: String,
            enum: ['register', 'login'],
            required: true,
        },

        otp: {
            type: String,
            required: true,
        },

        expiresAt: {
            type: Date,
            required: true,
        },

        lastSentAt: {
            type: Date,
            required: true,
        },

        resendCount: {
            type: Number,
            default: 0,
        },

        isUsed: {
            type: Boolean,
            default: false,
        },

        registrationData: {
            type: Object,
            default: null,
        },
    },
    {
        timestamps: true,
    },
);

studentOtpSchema.index({ phone: 1, type: 1 }, { unique: true });
studentOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('StudentOtp', studentOtpSchema);