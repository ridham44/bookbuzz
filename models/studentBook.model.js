const mongoose = require('mongoose');

const academicDistributionSchema = new mongoose.Schema(
    {
        branchId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Branch',
        },
        branchName: {
            type: String,
            trim: true,
        },
        semesters: [
            {
                type: Number,
            },
        ],
    },
    { _id: false },
);

const studentBookSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            required: true,
        },

        masterBookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Book',
            required: true,
        },

        title: {
            type: String,
            required: true,
            trim: true,
        },

        author: {
            type: String,
            required: true,
            trim: true,
        },

        universityId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'University',
            default: null,
        },

        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'College',
            default: null,
        },

        branchId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Branch',
            default: null,
        },

        semester: {
            type: Number,
            default: null,
            min: 1,
        },

        publisherName: {
            type: String,
            trim: true,
            default: '',
        },

        isbn: {
            type: String,
            trim: true,
            default: '',
        },

        bookType: {
            type: String,
            default: 'Old Book',
        },

        language: {
            type: String,
            trim: true,
            default: '',
        },

        edition: {
            type: String,
            trim: true,
            default: '',
        },

        originalPrice: {
            type: Number,
            default: 0,
        },

        estimatedEarningPrice: {
            type: Number,
            default: 0,
            min: 0,
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
        },

        description: {
            type: String,
            trim: true,
            default: '',
        },

        images: [
            {
                type: String,
                required: true,
            },
        ],

        academicDistribution: {
            type: [academicDistributionSchema],
            default: [],
        },

        userBookStatus: {
            type: String,
            enum: ['sell', 'not_sell', 'exchange', 'sold', 'rejected'],
            default: 'sell',
        },

        exchangeEnabled: {
            type: Boolean,
            default: false,
        },

        adminStatus: {
            type: String,
            enum: ['pending', 'accepted', 'rejected'],
            default: 'pending',
        },

        adminPricePercentage: {
            type: Number,
            min: 0,
            max: 100,
            default: null,
        },

        adminSuggestedPrice: {
            type: Number,
            default: null,
        },

        adminDescription: {
            type: String,
            trim: true,
            default: '',
        },

        rejectionReason: {
            type: String,
            trim: true,
            default: '',
        },

        saleStatus: {
            type: String,
            enum: ['available', 'partially_sold', 'sold'],
            default: 'available',
        },

        deletedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true },
);

studentBookSchema.pre('save', function () {
    if (!this.availableQuantity && this.availableQuantity !== 0) {
        this.availableQuantity = this.quantity;
    }

    if (this.availableQuantity === 0) {
        this.saleStatus = 'sold';
    } else if (this.availableQuantity < this.quantity) {
        this.saleStatus = 'partially_sold';
    } else {
        this.saleStatus = 'available';
    }
});

studentBookSchema.pre('findOneAndUpdate', function () {
    const update = this.getUpdate() || {};

    const quantity = update.quantity;
    let availableQuantity = update.availableQuantity;

    if (quantity !== undefined) {
        if (availableQuantity === undefined) {
            availableQuantity = quantity;
            update.availableQuantity = quantity;
        }

        if (availableQuantity === 0) {
            update.saleStatus = 'sold';
        } else if (availableQuantity < quantity) {
            update.saleStatus = 'partially_sold';
        } else {
            update.saleStatus = 'available';
        }
    }

    this.setUpdate(update);
});
module.exports = mongoose.model('StudentBook', studentBookSchema);
