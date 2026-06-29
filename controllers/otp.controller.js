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

const sendSms = async (phone, otpCode) => {
    try {
        const message = `${otpCode} is your BookBuzz verification code. Valid for 10 minutes. Do not share this code with anyone.`;
        const url = `http://sms.hspsms.com/sendSMS?username=bookbuzz&message=${encodeURIComponent(message)}&sendername=BOOKBZ&smstype=TRANS&numbers=${phone}&apikey=e219af33-35aa-4894-8845-63d98a8b1232`;
        const response = await fetch(url);
        const data = await response.text();
        console.log('SMS API Response:', data);
    } catch (error) {
        console.error('Error sending SMS:', error);
    }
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

    await sendSms(phone, otpCode);

    return {
        success: true,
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

    await sendSms(phone, newOtp);

    return {
        success: true,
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
