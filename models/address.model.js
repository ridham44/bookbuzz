const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            required: true,
        },
        label: {
            type: String,
            trim: true,
            default: 'Home',
        },
        fullName: {
            type: String,
            trim: true,
            required: true,
        },
        phone: {
            type: String,
            trim: true,
            required: true,
        },
        addressLine1: { type: String, trim: true, required: true },
        addressLine2: { type: String, trim: true },
        city: { type: String, trim: true, required: true },
        state: { type: String, trim: true, required: true },
        country: { type: String, trim: true, default: 'India' },
        pincode: { type: String, trim: true, required: true },
        isDefault: { type: Boolean, default: false },
        deletedAt: { type: Date, default: null },
    },
    { timestamps: true },
);

module.exports = mongoose.model('Address', addressSchema);
