const status = require('../utils/statusCodes');

const nameRegex = /^[A-Za-z\s]+$/;
const phoneRegex = /^[0-9]{10}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.validateCreatePublisher = (req, res, next) => {
    try {
        const { name, email, phone, website } = req.body;

        if (!name) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Name is required',
            });
        }

        if (!nameRegex.test(name)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Name must contain only alphabets',
            });
        }

        if (!email) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Email is required',
            });
        }

        if (!emailRegex.test(email)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid email format',
            });
        }

        if (!phone) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Phone is required',
            });
        }

        if (!phoneRegex.test(phone)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Phone must be 10 digits',
            });
        }

        if (website) {
            const websiteRegex = /^(https?:\/\/|www\.)[^\s]+\.[^\s]+$/;

            if (!websiteRegex.test(website)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Website must start with http://, https://, or www.',
                });
            }
        }

        next();
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.validateUpdatePublisher = (req, res, next) => {
    try {
        const { email, phone } = req.body;

        if (email && !emailRegex.test(email)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid email format',
            });
        }

        if (phone && !phoneRegex.test(phone)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Phone must be 10 digits',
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
