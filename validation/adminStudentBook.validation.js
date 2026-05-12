const status = require('../utils/statusCodes');

exports.validateReviewStudentBook = (req, res, next) => {
    try {
        const { adminStatus, adminPricePercentage, adminSuggestedPrice, adminDescription, rejectionReason } = req.body;

        if (!adminStatus) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'adminStatus is required',
            });
        }

        if (!['accepted', 'rejected'].includes(adminStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'adminStatus must be either accepted or rejected',
            });
        }

        if (adminDescription !== undefined && typeof adminDescription !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'adminDescription must be a string',
            });
        }

        if (rejectionReason !== undefined && typeof rejectionReason !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'rejectionReason must be a string',
            });
        }

        if (adminStatus === 'accepted') {
            if (
                adminPricePercentage !== undefined &&
                adminPricePercentage !== null &&
                adminPricePercentage !== '' &&
                (isNaN(adminPricePercentage) || Number(adminPricePercentage) < 0 || Number(adminPricePercentage) > 100)
            ) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'adminPricePercentage must be between 0 and 100',
                });
            }

            if (
                adminSuggestedPrice !== undefined &&
                adminSuggestedPrice !== null &&
                adminSuggestedPrice !== '' &&
                (isNaN(adminSuggestedPrice) || Number(adminSuggestedPrice) < 0)
            ) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'adminSuggestedPrice must be a valid positive number',
                });
            }
        }

        if (adminStatus === 'rejected' && (!rejectionReason || !String(rejectionReason).trim())) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'rejectionReason is required when adminStatus is rejected',
            });
        }

        return next();
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.validateReviewStudentBookBundle = (req, res, next) => {
    try {
        const { adminStatus, adminPricePercentage, adminSuggestedPrice, adminDescription, rejectionReason } = req.body;

        if (!adminStatus) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'adminStatus is required',
            });
        }

        if (!['accepted', 'rejected'].includes(adminStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'adminStatus must be either accepted or rejected',
            });
        }

        if (adminDescription !== undefined && typeof adminDescription !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'adminDescription must be a string',
            });
        }

        if (rejectionReason !== undefined && typeof rejectionReason !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'rejectionReason must be a string',
            });
        }

        if (adminStatus === 'accepted') {
            if (
                adminPricePercentage !== undefined &&
                adminPricePercentage !== null &&
                adminPricePercentage !== '' &&
                (isNaN(adminPricePercentage) || Number(adminPricePercentage) < 0 || Number(adminPricePercentage) > 100)
            ) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'adminPricePercentage must be between 0 and 100',
                });
            }

            if (
                adminSuggestedPrice !== undefined &&
                adminSuggestedPrice !== null &&
                adminSuggestedPrice !== '' &&
                (isNaN(adminSuggestedPrice) || Number(adminSuggestedPrice) < 0)
            ) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'adminSuggestedPrice must be a valid positive number',
                });
            }
        }

        if (adminStatus === 'rejected' && (!rejectionReason || !String(rejectionReason).trim())) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'rejectionReason is required when adminStatus is rejected',
            });
        }

        return next();
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};