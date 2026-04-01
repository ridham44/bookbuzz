const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../config/auth');
const status = require('../utils/statusCodes');

module.exports = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization || req.headers.Authorization;
        const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
        const rawAuthorizationToken = authHeader && !authHeader.startsWith('Bearer ') ? String(authHeader).trim() : null;
        const fallbackToken = req.headers['x-access-token'] || req.headers['token'];

        const token = bearerToken || rawAuthorizationToken || fallbackToken;

        if (!token) {
            return res.status(status.Unauthorized).json({
                success: false,
                message: 'Unauthorized: No token provided',
            });
        }

        const decoded = jwt.verify(token, jwtConfig.accessTokenSecret);

        // Extract only required fields
        req.user = {
            id: decoded.id,
            name: decoded.name,
            email: decoded.email,
            //role: decoded.role,
        };

        next();
    } catch (error) {
        return res.status(status.Unauthorized).json({
            success: false,
            message: 'Unauthorized: Invalid or expired token',
        });
    }
};
