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

        const admin = await Admin.findOne({ email });
        if (!admin) {
            return res.status(status.Unauthorized).json({
                success: false,
                message: 'Invalid credentials',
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
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Login successful',
            token,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
