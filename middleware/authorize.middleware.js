const status = require('../utils/statusCodes');

const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(status.Unauthorized).json({
                success: false,
                message: 'Unauthorized',
            });
        }
        console.log('User role:', req.user.role);
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(status.Forbidden).json({
                success: false,
                message: 'Access denied',
            });
        }

        next();
    };
};

module.exports = authorize;