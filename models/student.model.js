const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
        },
        role: {
            type: String,
            enum: ['student'],
            default: 'student',
        },
        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            unique: true,
        },

        isPhoneVerified: {
            type: Boolean,
            default: false,
        },
        academicDetailsCompleted: {
            type: Boolean,
            default: false,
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
        },

        universityName: {
            type: String,
            trim: true,
        },

        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'College',
        },

        collegeName: {
            type: String,
            trim: true,
        },

        departmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
        },

        departmentName: {
            type: String,
            trim: true,
        },

        branchId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Branch',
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
