const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        departmentId: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
            required: true,
        }],

        departmentName: [{
            type: String,
            trim: true,
        }],

        collegeId: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'College',
            required: true,
        }],

        collegeName: [{
            type: String,
            trim: true,
        }],

        // stream: {
        //     type: String,
        //     enum: ['UG', 'PG'],
        //     required: true,
        // },

        duration: {
            type: Number,
            min: 1,
            max: 11,
            required: true,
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

module.exports = mongoose.model('Branch', branchSchema);