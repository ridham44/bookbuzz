const mongoose = require('mongoose');
const status = require('../utils/statusCodes');

const nameRegex = /^[A-Za-z\s]+$/;

exports.validateCreateBranch = (req, res, next) => {
    try {
        const { name, departmentId, departmentIds, departmentName, stream, duration, status: branchStatus } = req.body;

        if (!name) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Branch name is required',
            });
        }

        if (!nameRegex.test(name)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Branch name must contain only alphabets',
            });
        }

        if (!departmentId && (!departmentIds || !Array.isArray(departmentIds) || departmentIds.length === 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Department id is required',
            });
        }

        if (departmentId && !mongoose.Types.ObjectId.isValid(departmentId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid department id',
            });
        }

        if (departmentIds && Array.isArray(departmentIds)) {
            for (let id of departmentIds) {
                if (!mongoose.Types.ObjectId.isValid(id)) {
                    return res.status(status.BadRequest).json({
                        success: false,
                        message: 'Invalid department id in array',
                    });
                }
            }
        }

        const { collegeIds } = req.body;
        if (collegeIds && Array.isArray(collegeIds)) {
            for (let id of collegeIds) {
                if (!mongoose.Types.ObjectId.isValid(id)) {
                    return res.status(status.BadRequest).json({
                        success: false,
                        message: 'Invalid college id in array',
                    });
                }
            }
        }

        if (departmentName && !nameRegex.test(departmentName)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Department name must contain only alphabets',
            });
        }

        // if (!stream) {
        //     return res.status(status.BadRequest).json({
        //         success: false,
        //         message: 'Stream is required',
        //     });
        // }

        // if (!['UG', 'PG'].includes(stream)) {
        //     return res.status(status.BadRequest).json({
        //         success: false,
        //         message: 'Stream must be UG or PG',
        //     });
        // }

        if (duration === undefined || duration === null || duration === '') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Duration is required',
            });
        }

        if (isNaN(duration) || Number(duration) < 1 || Number(duration) > 11) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Duration must be between 1 and 8',
            });
        }

        if (branchStatus && !['Active', 'Inactive'].includes(branchStatus)) {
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

exports.validateUpdateBranch = (req, res, next) => {
    try {
        const { name, departmentId, departmentIds, departmentName, stream, duration, status: branchStatus } = req.body;

        if (name && !nameRegex.test(name)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Branch name must contain only alphabets',
            });
        }

        if (departmentId && !mongoose.Types.ObjectId.isValid(departmentId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid department id',
            });
        }

        if (departmentIds && Array.isArray(departmentIds)) {
            for (let id of departmentIds) {
                if (!mongoose.Types.ObjectId.isValid(id)) {
                    return res.status(status.BadRequest).json({
                        success: false,
                        message: 'Invalid department id in array',
                    });
                }
            }
        }

        const { collegeIds } = req.body;
        if (collegeIds && Array.isArray(collegeIds)) {
            for (let id of collegeIds) {
                if (!mongoose.Types.ObjectId.isValid(id)) {
                    return res.status(status.BadRequest).json({
                        success: false,
                        message: 'Invalid college id in array',
                    });
                }
            }
        }

        if (departmentName && !nameRegex.test(departmentName)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Department name must contain only alphabets',
            });
        }

        // if (stream && !['UG', 'PG'].includes(stream)) {
        //     return res.status(status.BadRequest).json({
        //         success: false,
        //         message: 'Stream must be UG or PG',
        //     });
        // }

        if (duration !== undefined && (isNaN(duration) || Number(duration) < 1 || Number(duration) > 11)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Duration must be between 1 and 8',
            });
        }

        if (branchStatus && !['Active', 'Inactive'].includes(branchStatus)) {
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
