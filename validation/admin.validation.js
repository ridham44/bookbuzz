const status = require('../utils/statusCodes');
exports.registerValidation = (req, res, next) => {
    const { name, email, password, role } = req.body;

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

exports.changePasswordValidation = (req, res, next) => {
    let { email, oldPassword, newPassword, confirmPassword } = req.body;

    email = email?.trim();
    oldPassword = oldPassword?.trim();
    newPassword = newPassword?.trim();
    confirmPassword = confirmPassword?.trim();

    if (!email || !oldPassword || !newPassword || !confirmPassword) {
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

    if (newPassword.length < 6) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'New password must be at least 6 characters',
        });
    }

    if (newPassword !== confirmPassword) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'New password and confirm password do not match',
        });
    }

    if (oldPassword === newPassword) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'New password must be different from old password',
        });
    }

    next();
};
