const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            unique: true,
        },
        password: {
            type: String,
            required: true,
        },

        phone: {
            type: String,
            required: true,
            trim: true,
        },

        dateOfBirth: {
            type: Date,
            required: true,
        },

        gender: {
            type: String,
            enum: ['Male', 'Female', 'Other'],
            required: true,
        },

        city: {
            type: String,
            trim: true,
        },

        state: {
            type: String,
            trim: true,
        },

        country: {
            type: String,
            trim: true,
            default: 'India',
        },

        pincode: {
            type: String,
            trim: true,
        },

        permanentAddress: {
            type: String,
            trim: true,
        },

        profileImage: {
            type: String,
            default: null,
        },

        universityId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'University',
            required: true,
        },

        universityName: {
            type: String,
            trim: true,
        },

        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'College',
            required: true,
        },

        collegeName: {
            type: String,
            trim: true,
        },

        departmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
            required: true,
        },

        departmentName: {
            type: String,
            trim: true,
        },

        branchId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Branch',
            required: true,
        },

        branchName: {
            type: String,
            trim: true,
        },

        collegeCode: {
            type: String,
            trim: true,
        },

        branchCode: {
            type: String,
            trim: true,
        },

        courseMajor: {
            type: String,
            trim: true,
        },

        facultyAdvisor: {
            type: String,
            trim: true,
        },

        enrollmentDate: {
            type: Date,
        },

        currentSemester: {
            type: Number,
            min: 1,
            max: 12,
        },

        completedCredits: {
            type: Number,
            default: 0,
        },

        totalCredits: {
            type: Number,
            default: 0,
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
    {
        timestamps: true,
    },
);

module.exports = mongoose.model('Student', studentSchema);
