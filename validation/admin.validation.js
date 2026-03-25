const status = require('../utils/statusCodes');
exports.registerValidation = (req, res, next) => {
    const { name, email, password } = req.body;

    // Check required fields
    if (!name || !email || !password) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'All fields are required',
        });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid email format',
        });
    }

    if (password.length < 6) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Password must be at least 6 characters',
        });
    }
    const allowedRoles = ['admin', 'user'];

    if (role && !allowedRoles.includes(role)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Role must be admin or user',
        });
    }
    next();
};

exports.loginValidation = (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Email and password are required',
        });
    }

    next();
};
