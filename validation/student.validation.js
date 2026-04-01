const mongoose = require('mongoose');
const status = require('../utils/statusCodes');
const isValidPhone = (phone) => /^[0-9]{10}$/.test(phone);
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isValidOtp = (otp) => /^[0-9]{4,8}$/.test(String(otp));

exports.sendRegisterOtpValidation = (req, res, next) => {
    const {fullName, email, phone, dateOfBirth, gender, city, state, pincode, permanentAddress } = req.body;

    if (!fullName || !email || !phone || !dateOfBirth || !gender || !city || !state || !pincode || !permanentAddress) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'All personal details are required',
        });
    }

    if (!isValidEmail(email)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid email address',
        });
    }

    if (!isValidPhone(phone)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Phone number must be 10 digits',
        });
    }

    if (!['Male', 'Female', 'Other'].includes(gender)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid gender',
        });
    }

    next();
};

exports.phoneValidation = (req, res, next) => {
    const { phone } = req.body;

    if (!phone) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Phone is required',
        });
    }

    if (!isValidPhone(phone)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Phone number must be 10 digits',
        });
    }

    next();
};

exports.otpValidation = (req, res, next) => {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Phone and otp are required',
        });
    }

    if (!isValidPhone(phone)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Phone number must be 10 digits',
        });
    }

    if (!isValidOtp(otp)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid otp format',
        });
    }

    next();
};

exports.addAcademicDetailsValidation = (req, res, next) => {
    const { universityId, collegeId, departmentId, branchId, enrollmentDate, currentSemester, completedCredits, totalCredits } = req.body;

    if (!universityId || !collegeId || !departmentId || !branchId || !enrollmentDate || !currentSemester) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'All required academic details must be provided',
        });
    }

    if (!mongoose.Types.ObjectId.isValid(universityId)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid university id',
        });
    }

    if (!mongoose.Types.ObjectId.isValid(collegeId)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid college id',
        });
    }

    if (!mongoose.Types.ObjectId.isValid(departmentId)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid department id',
        });
    }

    if (!mongoose.Types.ObjectId.isValid(branchId)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid branch id',
        });
    }

    if (isNaN(Number(currentSemester)) || Number(currentSemester) < 1 || Number(currentSemester) > 12) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Current semester must be between 1 and 12',
        });
    }

    if (completedCredits !== undefined && completedCredits !== null && isNaN(Number(completedCredits))) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Completed credits must be a number',
        });
    }

    if (totalCredits !== undefined && totalCredits !== null && isNaN(Number(totalCredits))) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Total credits must be a number',
        });
    }

    if (
        completedCredits !== undefined &&
        completedCredits !== null &&
        totalCredits !== undefined &&
        totalCredits !== null &&
        Number(completedCredits) > Number(totalCredits)
    ) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Completed credits cannot be greater than total credits',
        });
    }

    next();
};
