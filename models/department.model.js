const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        collegeId: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'College',
            required: true,
        }],

        collegeName: [{
            type: String,
        }],

        // category: {
        //     type: String,
        // },

        // facultyCount: {
        //     type: Number,
        //     default: 0,
        // },

        // studentEnrollment: {
        //     type: Number,
        //     default: 0,
        // },

        status: {
            type: String,
            enum: ['Active', 'Inactive'],
            default: 'Active',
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

module.exports = mongoose.model('Department', departmentSchema);
