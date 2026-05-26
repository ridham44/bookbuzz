const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
        },
        type: {
            type: String,
            required: true,
            enum: ['new_registration', 'new_order', 'order_status_change', 'new_sell_book', 'general', 'stock_alert'],
        },
        target: {
            type: String,
            required: true,
            enum: ['admin', 'student'],
        },
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            default: null,
        },
        adminId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin',
            default: null,
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        readBy: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Admin',
            },
        ],
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    },
);

notificationSchema.post('save', function (doc) {
    try {
        const { sendNotification } = require('../utils/socket');
        sendNotification(doc.target, 'new_notification', doc);
    } catch (err) {
        console.error('Error emitting socket notification from middleware:', err);
    }
});

module.exports = mongoose.model('Notification', notificationSchema);

