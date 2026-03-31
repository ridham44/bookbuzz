const bcrypt = require('bcrypt');
const Admin = require('../models/admin.model');
const { generateToken } = require('../utils/jwt');
const status = require('../utils/statusCodes');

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
        const { email, password } = req.body;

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

        const token = generateToken({
            id: admin._id,
            email: admin.email,
            role: admin.role, // include role in token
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
