const status = require('../utils/statusCodes');

exports.validateCreateAdminStudentBookBundle = (req, res, next) => {
    try {
        const { title, bookIds, bundleOriginalPrice, bundleSellingPrice, originalPrice, sellingPrice } = req.body;

        if (!req.file) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'bundleImage is required',
            });
        }

        if (title !== undefined && title !== null && typeof title !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'title must be a string',
            });
        }

        const priceValues = [bundleOriginalPrice, bundleSellingPrice, originalPrice, sellingPrice].filter(
            (value) => value !== undefined && value !== null && value !== '',
        );

        for (const value of priceValues) {
            if (isNaN(value) || Number(value) < 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'bundle prices must be valid positive numbers',
                });
            }
        }

        const parsedBookIds = Array.isArray(bookIds)
            ? bookIds
            : typeof bookIds === 'string'
                ? (() => {
                      try {
                          return JSON.parse(bookIds);
                      } catch (error) {
                          return null;
                      }
                  })()
                : null;

        if (!Array.isArray(parsedBookIds) || parsedBookIds.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'bookIds is required',
            });
        }

        const normalizedBookIds = parsedBookIds.map((bookId) => String(bookId).trim());
        const uniqueBookIds = [...new Set(normalizedBookIds)];

        if (uniqueBookIds.length !== normalizedBookIds.length) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'bookIds must not contain duplicates',
            });
        }

        const invalidBookId = normalizedBookIds.find((bookId) => !bookId);

        if (invalidBookId) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'bookIds must contain valid book ids',
            });
        }

        req.body.bookIds = normalizedBookIds;
        // Optional academicDistribution validation: must be an array or JSON array string of { branchId, semesters }
        if (req.body.academicDistribution !== undefined) {
            const raw = req.body.academicDistribution;
            let parsed = raw;
            if (typeof parsed === 'string') {
                try {
                    parsed = JSON.parse(parsed);
                } catch (err) {
                    return res.status(status.BadRequest).json({ success: false, message: 'academicDistribution must be a valid JSON array' });
                }
            }

            if (!Array.isArray(parsed)) {
                return res.status(status.BadRequest).json({ success: false, message: 'academicDistribution must be an array' });
            }

            const normalized = parsed.map((item) => {
                return {
                    universityId: item.universityId,
                    collegeId: item.collegeId,
                    departmentId: item.departmentId,
                    branchId: item.branchId,
                    semesters: Array.isArray(item.semesters) ? item.semesters.map((s) => Number(s)).filter((n) => !Number.isNaN(n) && n >= 1) : [],
                };
            });

            // basic duplicate branchId check
            const branchIds = normalized.map((i) => String(i.branchId));
            const unique = new Set(branchIds);
            if (unique.size !== branchIds.length) {
                return res.status(status.BadRequest).json({ success: false, message: 'Duplicate branchId in academicDistribution' });
            }

            req.body.academicDistribution = normalized;
        }
        return next();
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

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