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
                collegeId: String,
                collegeName: String,
                branchId: String,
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

bookSchema.pre('save', async function () {
    // Out of stock alert
    if (this.isModified('stock') && this.stock === 0) {
        try {
            const Notification = mongoose.model('Notification');
            const outOfStockNotif = new Notification({
                type: 'stock_alert',
                target: 'admin',
                title: 'Marketplace Book Out of Stock',
                message: `The marketplace book "${this.title}" by ${this.author || 'Unknown'} has run out of stock (Qty: 0) or was set to 0.`,
            });
            await outOfStockNotif.save();
            console.log('✅ Stock alert notification automatically created for Book:', outOfStockNotif._id);
        } catch (err) {
            console.error('❌ Stock alert automatic notification failed for Book:', err);
        }
    }

    // Wishlist back-in-stock alert
    if (this.isModified('stock') && this.stock > 0) {
        try {
            const original = await mongoose.model('Book').findById(this._id);
            if (original && original.stock === 0) {
                const SavedBook = mongoose.model('SavedBook');
                const wishlistEntries = await SavedBook.find({ bookId: this._id, deletedAt: null });
                if (wishlistEntries.length > 0) {
                    const Notification = mongoose.model('Notification');
                    const notificationsToCreate = wishlistEntries.map(entry => ({
                        type: 'order_status_change',
                        target: 'student',
                        studentId: entry.studentId,
                        title: 'Wishlist Book Back in Stock!',
                        message: `Great news! The book "${this.title}" by ${this.author || 'Unknown'} from your wishlist is now back in stock and available for purchase!`,
                    }));
                    
                    const createdNotifs = await Notification.insertMany(notificationsToCreate);
                    console.log(`✅ Wishlist back-in-stock notifications sent to ${createdNotifs.length} students.`);
                    
                    try {
                        const { sendNotification } = require('../utils/socket');
                        for (const notif of createdNotifs) {
                            sendNotification('student', 'new_notification', notif);
                        }
                    } catch (socketErr) {
                        console.error('❌ Failed to emit wishlist back-in-stock socket events:', socketErr);
                    }
                }
            }
        } catch (err) {
            console.error('❌ Wishlist back-in-stock notification flow failed in pre-save:', err);
        }
    }
});

module.exports = mongoose.model('Book', bookSchema);
