const mongoose = require('mongoose');
const status = require('../utils/statusCodes');

const nameRegex = /^[A-Za-z\s]+$/;

exports.validateCreateDepartment = (req, res, next) => {
    try {
        const { name, collegeId, collegeName, status: departmentStatus } = req.body;

        if (!name) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Department name is required',
            });
        }

        if (!nameRegex.test(name)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Department name must contain only alphabets',
            });
        }

        if (!collegeId) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'College id is required',
            });
        }

        if (!mongoose.Types.ObjectId.isValid(collegeId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid college id',
            });
        }

        if (collegeName && !nameRegex.test(collegeName)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'College name must contain only alphabets',
            });
        }

        if (departmentStatus && !['Active', 'Inactive'].includes(departmentStatus)) {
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

exports.validateUpdateDepartment = (req, res, next) => {
    try {
        const { name, collegeId, collegeName, status: departmentStatus } = req.body;

        if (name && !nameRegex.test(name)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Department name must contain only alphabets',
            });
        }

        if (collegeId && !mongoose.Types.ObjectId.isValid(collegeId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid college id',
            });
        }

        if (collegeName && !nameRegex.test(collegeName)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'College name must contain only alphabets',
            });
        }

        if (departmentStatus && !['Active', 'Inactive'].includes(departmentStatus)) {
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
