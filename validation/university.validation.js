const status = require('../utils/statusCodes');

const nameRegex = /^[A-Za-z\s\-]+$/;

exports.validateCreateUniversity = (req, res, next) => {
    try {
        const { name, country, state, city, pincode, status: uniStatus } = req.body;

        if (!name) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'University name is required',
            });
        }

        if (!nameRegex.test(name)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'University name must contain only alphabets',
            });
        }

        if (!country) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Country is required',
            });
        }

        if (!nameRegex.test(country)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Country must contain only alphabets',
            });
        }

        if (!state) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'State is required',
            });
        }

        if (!nameRegex.test(state)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'State must contain only alphabets',
            });
        }

        if (!city) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'City is required',
            });
        }

        if (!nameRegex.test(city)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'City must contain only alphabets',
            });
        }

        if (uniStatus && !['Active', 'Inactive', 'Pending'].includes(uniStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid status',
            });
        }

        if (pincode && !/^\d{5,6}$/.test(pincode)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Pincode must be a valid 5 or 6 digit number',
            });
        }

        next();
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.validateUpdateUniversity = (req, res, next) => {
    try {
        const { name, country, state, city, status: uniStatus } = req.body;

        if (name && !nameRegex.test(name)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'University name must contain only alphabets',
            });
        }

        if (country && !nameRegex.test(country)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Country must contain only alphabets',
            });
        }

        if (state && !nameRegex.test(state)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'State must contain only alphabets',
            });
        }

        if (city && !nameRegex.test(city)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'City must contain only alphabets',
            });
        }

        if (uniStatus && !['Active', 'Inactive', 'Pending'].includes(uniStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid status',
            });
        }

        next();
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
