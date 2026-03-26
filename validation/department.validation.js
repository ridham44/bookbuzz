const mongoose = require('mongoose');
const status = require('../utils/statusCodes');

const nameRegex = /^[A-Za-z\s]+$/;

exports.validateCreateDepartment = (req, res, next) => {
    try {
        const { name, collegeId, collegeName, category, facultyCount, studentEnrollment, status: departmentStatus } = req.body;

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

        if (category && !nameRegex.test(category)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Category must contain only alphabets',
            });
        }

        if (facultyCount !== undefined && (isNaN(facultyCount) || Number(facultyCount) < 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Faculty count must be a valid non-negative number',
            });
        }

        if (studentEnrollment !== undefined && (isNaN(studentEnrollment) || Number(studentEnrollment) < 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Student enrollment must be a valid non-negative number',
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
        const { name, collegeId, collegeName, category, facultyCount, studentEnrollment, status: departmentStatus } = req.body;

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

        if (category && !nameRegex.test(category)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Category must contain only alphabets',
            });
        }

        if (facultyCount !== undefined && (isNaN(facultyCount) || Number(facultyCount) < 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Faculty count must be a valid non-negative number',
            });
        }

        if (studentEnrollment !== undefined && (isNaN(studentEnrollment) || Number(studentEnrollment) < 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Student enrollment must be a valid non-negative number',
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
