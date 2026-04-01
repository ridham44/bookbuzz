const jwt = require('jsonwebtoken');
const otpGenerator = require('otp-generator');

const StudentOtp = require('../models/otp.model');
const { jwt: jwtConfig, otp: otpConfig } = require('../config/auth');

exports.generateOtp = () => {
    return otpGenerator.generate(otpConfig.length, {
        upperCaseAlphabets: false,
        lowerCaseAlphabets: false,
        specialChars: false,
    });
};

exports.sendOtp = async (phone, type, registrationData = null) => {
    const now = new Date();
    const otpCode = exports.generateOtp();

    let otpRecord = await StudentOtp.findOne({
        phone,
        type,
    });

    if (!otpRecord) {
        otpRecord = await StudentOtp.create({
            phone,
            type,
            otp: otpCode,
            expiresAt: new Date(now.getTime() + otpConfig.expiryInMinutes * 60 * 1000),
            lastSentAt: now,
            resendCount: 0,
            isUsed: false,
            registrationData: registrationData || null,
        });
    } else {
        otpRecord.otp = otpCode;
        otpRecord.expiresAt = new Date(now.getTime() + otpConfig.expiryInMinutes * 60 * 1000);
        otpRecord.lastSentAt = now;
        otpRecord.resendCount = 0;
        otpRecord.isUsed = false;

        if (registrationData) {
            otpRecord.registrationData = registrationData;
        }

        await otpRecord.save();
    }

    return {
        success: true,
        otp: otpCode,
    };
};

exports.resendOtp = async (phone, type) => {
    const now = new Date();

    const otpRecord = await StudentOtp.findOne({
        phone,
        type,
        isUsed: false,
    });

    if (!otpRecord) {
        return {
            success: false,
            message: 'No OTP request found',
        };
    }

    if (otpRecord.expiresAt < now) {
        return {
            success: false,
            message: 'OTP expired. Please request a new OTP',
        };
    }

    const diff = (now - otpRecord.lastSentAt) / 1000;

    if (diff < otpConfig.resendCooldown) {
        return {
            success: false,
            message: `Wait ${Math.ceil(otpConfig.resendCooldown - diff)} seconds`,
        };
    }

    if (otpRecord.resendCount >= otpConfig.maxResend) {
        return {
            success: false,
            message: 'Max resend limit reached',
        };
    }

    const newOtp = exports.generateOtp();

    otpRecord.otp = newOtp;
    otpRecord.expiresAt = new Date(now.getTime() + otpConfig.expiryInMinutes * 60 * 1000);
    otpRecord.lastSentAt = now;
    otpRecord.resendCount += 1;
    otpRecord.isUsed = false;

    await otpRecord.save();

    return {
        success: true,
        otp: newOtp,
    };
};

exports.verifyOtp = async (phone, enteredOtp, type) => {
    const otpRecord = await StudentOtp.findOne({
        phone,
        type,
        isUsed: false,
    });

    if (!otpRecord) {
        return {
            success: false,
            message: 'OTP not found',
        };
    }

    if (otpRecord.expiresAt < new Date()) {
        return {
            success: false,
            message: 'OTP expired',
        };
    }

    if (otpRecord.otp !== enteredOtp) {
        return {
            success: false,
            message: 'Invalid OTP',
        };
    }

    otpRecord.isUsed = true;
    await otpRecord.save();

    return {
        success: true,
        registrationData: otpRecord.registrationData || null,
    };
};

exports.generateToken = (payload) => {
    return jwt.sign(payload, jwtConfig.accessTokenSecret, {
        expiresIn: jwtConfig.accessTokenExpiry,
    });
};
