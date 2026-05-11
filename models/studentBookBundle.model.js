const mongoose = require('mongoose');

const studentBookBundleSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            required: true,
        },
        title: {
            type: String,
            trim: true,
            default: '',
        },
        bookIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'StudentBook',
                required: true,
            },
        ],
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model('StudentBookBundle', studentBookBundleSchema);
