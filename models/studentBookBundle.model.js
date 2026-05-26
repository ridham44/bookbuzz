const mongoose = require('mongoose');

const studentBookBundleSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            default: null,
        },
        createdByAdminId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin',
            default: null,
        },
        createdByAdminName: {
            type: String,
            trim: true,
            default: '',
        },
        bundleType: {
            type: String,
            enum: ['student', 'admin'],
            default: 'student',
        },
        bundleImage: {
            type: String,
            trim: true,
            default: '',
        },
        bundleOriginalPrice: {
            type: Number,
            default: 0,
            min: 0,
        },
        bundleSellingPrice: {
            type: Number,
            default: 0,
            min: 0,
        },
        title: {
            type: String,
            trim: true,
            default: '',
        },
        userBookStatus: {
            type: String,
            enum: ['sell', 'not_sell', 'exchange', 'sold', 'rejected'],
            default: 'sell',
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
        academicDistribution: [
            {
                universityId: mongoose.Schema.Types.ObjectId,
                collegeId: mongoose.Schema.Types.ObjectId,
                departmentId: mongoose.Schema.Types.ObjectId,
                branchId: mongoose.Schema.Types.ObjectId,

                semesters: [Number],
            },
        ],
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
        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'active',
        }
    },
    { timestamps: true },
);

module.exports = mongoose.model('StudentBookBundle', studentBookBundleSchema);
