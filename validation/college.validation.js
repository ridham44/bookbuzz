const mongoose = require('mongoose');
const status = require('../utils/statusCodes');

const nameRegex = /^[A-Za-z\s]+$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^[0-9]{10}$/;
const pincodeRegex = /^[0-9]{6}$/;

exports.validateCreateCollege = (req, res, next) => {
    try {
        const { name, universityId, country, state, city, contactName, email, phone, pincode, status: collegeStatus } = req.body;

        if (!name) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'College name is required',
            });
        }

        if (!nameRegex.test(name)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'College name must contain only alphabets',
            });
        }

        if (!universityId) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'University id is required',
            });
        }

        if (!mongoose.Types.ObjectId.isValid(universityId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid university id',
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

        if (contactName && !nameRegex.test(contactName)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Contact name must contain only alphabets',
            });
        }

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

        if (pincode && !pincodeRegex.test(pincode)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Pincode must be 6 digits',
            });
        }

        if (collegeStatus && !['Active', 'Inactive'].includes(collegeStatus)) {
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

exports.validateUpdateCollege = (req, res, next) => {
    try {
        const { name, universityId, country, state, city, contactName, email, phone, pincode, status: collegeStatus } = req.body;

        if (name && !nameRegex.test(name)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'College name must contain only alphabets',
            });
        }

        if (universityId && !mongoose.Types.ObjectId.isValid(universityId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid university id',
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

        if (contactName && !nameRegex.test(contactName)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Contact name must contain only alphabets',
            });
        }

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

        if (pincode && !pincodeRegex.test(pincode)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Pincode must be 6 digits',
            });
        }

        if (collegeStatus && !['Active', 'Inactive'].includes(collegeStatus)) {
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
