const status = require('../utils/statusCodes');

exports.validateCreateBook = (req, res, next) => {
    try {
        const { title, author, publisherId, isbn, originalPrice, sellingPrice, stock, academicDistribution } = req.body;

        if (!title) {
            return res.status(status.BadRequest).json({ success: false, message: 'Title is required' });
        }

        if (!author) {
            return res.status(status.BadRequest).json({ success: false, message: 'Author is required' });
        }

        if (!publisherId) {
            return res.status(status.BadRequest).json({ success: false, message: 'Publisher is required' });
        }

        if (isbn) {
            const isbnRegex = /^(?:\d{9}[\dXx]|\d{13})$/;

            if (!isbnRegex.test(isbn.replace(/-/g, ''))) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid ISBN format',
                });
            }
        }

        if (originalPrice !== undefined && !Number.isInteger(originalPrice)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Original price must be an integer',
            });
        }

        if (sellingPrice !== undefined && !Number.isInteger(sellingPrice)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Selling price must be an integer',
            });
        }

        if (sellingPrice > originalPrice) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Selling price cannot be greater than original price',
            });
        }

        if (stock !== undefined && !Number.isInteger(stock)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Stock must be an integer',
            });
        }

        if (!academicDistribution || !academicDistribution.length) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Academic distribution is required',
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

exports.validateUpdateBook = (req, res, next) => {
    try {
        const { sellingPrice, originalPrice } = req.body;

        if (sellingPrice && originalPrice && sellingPrice > originalPrice) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Selling price cannot be greater than original price',
            });
        }

        next();
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};
