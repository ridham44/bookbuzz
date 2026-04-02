const bcrypt = require('bcrypt');
const Admin = require('../models/admin.model');
const { generateToken } = require('../utils/jwt');
const status = require('../utils/statusCodes');
const LogLogin = require('../models/session.model');
const mongoose = require('mongoose');

exports.register = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        const existing = await Admin.findOne({ email });
        if (existing) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Email already exists',
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const admin = await Admin.create({
            name,
            email,
            password: hashedPassword,
            role: role || 'user',
        });

        return res.status(status.CREATED).json({
            success: true,
            message: 'Registered successfully',
            data: admin,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password, deviceId, deviceType } = req.body;

        const admin = await Admin.findOne({
            email,
            role: 'admin',
            deletedAt: null,
        });

        if (!admin) {
            return res.status(status.Unauthorized).json({
                success: false,
                message: 'Invalid credentials or not an admin',
            });
        }

        const isMatch = await bcrypt.compare(password, admin.password);

        if (!isMatch) {
            return res.status(status.Unauthorized).json({
                success: false,
                message: 'Invalid credentials',
            });
        }

        const isAdmin = admin.role === 'admin';

        const token = generateToken({
            id: admin._id,
            email: admin.email,
            role: admin.role,
            isAdmin,
            deviceId,
        });

        const forwardedFor = req.headers['x-forwarded-for'];
        const realIp = forwardedFor ? forwardedFor.split(',')[0].trim() : req.socket?.remoteAddress || req.ip;

        console.log('req.ip:', req.ip,realIp);
        console.log('remoteAddress:', req.socket?.remoteAddress);
        console.log('x-forwarded-for:', req.headers['x-forwarded-for']);
        console.log('user-agent:', req.headers['user-agent']);

        await LogLogin.create({
            userId: admin._id,
            isAdmin,
            ipAddress: req.ip || req.connection.remoteAddress || null,
            browserDetail: req.headers['user-agent'] || null,
            isLogin: true,
            deviceType: deviceType || 'web',
            deviceId: deviceId || null,
            token,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Admin login successful',
            token,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.logout = async (req, res) => {
    try {
        const logLogin = await LogLogin.findOne({
            userId: new mongoose.Types.ObjectId(req.user.id),
            isLogin: true,
        }).sort({ createdAt: -1 });

        console.log('Logout logLogin:', logLogin);

        if (!logLogin) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Active login session not found',
            });
        }

        const logoutAt = new Date();
        const diffMs = logoutAt - logLogin.createdAt;

        const totalSeconds = Math.floor(diffMs / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        logLogin.logoutAt = logoutAt;
        logLogin.sessionDuration = `${hours}h ${minutes}m ${seconds}s`;
        logLogin.isLogin = false;

        await logLogin.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Logout successful',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getLogLoginList = async (req, res) => {
    try {
        const { page = 1, limit = 10, isAdmin, isLogin, userId, deviceType, search } = req.query;

        const filter = {};

        if (typeof isAdmin !== 'undefined') {
            filter.isAdmin = isAdmin === 'true';
        }

        if (typeof isLogin !== 'undefined') {
            filter.isLogin = isLogin === 'true';
        }

        if (userId) {
            filter.userId = userId;
        }

        if (deviceType) {
            filter.deviceType = { $regex: deviceType, $options: 'i' };
        }

        if (search) {
            filter.$or = [
                { ipAddress: { $regex: search, $options: 'i' } },
                { browserDetail: { $regex: search, $options: 'i' } },
                { deviceType: { $regex: search, $options: 'i' } },
                { deviceId: { $regex: search, $options: 'i' } },
            ];
        }

        const pageNumber = Number(page);
        const limitNumber = Number(limit);
        const skip = (pageNumber - 1) * limitNumber;

        const total = await LogLogin.countDocuments(filter);

        const data = await LogLogin.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNumber);

        return res.status(status.OK).json({
            success: true,
            message: 'Log login list fetched successfully',
            total,
            page: pageNumber,
            limit: limitNumber,
            data,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
exports.changePassword = async (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body;

        const adminId = req.user.id;

        const admin = await Admin.findOne({
            _id: adminId,
            deletedAt: null,
        });

        if (!admin) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Admin not found',
            });
        }

        const isPasswordMatch = await bcrypt.compare(oldPassword, admin.password);

        if (!isPasswordMatch) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Old password is incorrect',
            });
        }

        if (oldPassword === newPassword) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'New password must be different from old password',
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        admin.password = hashedPassword;
        await admin.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Password changed successfully',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
