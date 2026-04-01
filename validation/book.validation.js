const status = require('../utils/statusCodes');

exports.validateCreateBook = (req, res, next) => {
    try {
        let { title, author, publisherId, isbn, originalPrice, sellingPrice, stock, academicDistribution } = req.body || {};

        if (!title) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Title is required',
            });
        }

        if (!author) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Author is required',
            });
        }

        if (!publisherId) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Publisher is required',
            });
        }

        if (isbn) {
            const cleanIsbn = isbn.replace(/[-\s]/g, '');
            const isbnRegex = /^(?:\d{9}[\dXx]|\d{13})$/;

            if (!isbnRegex.test(cleanIsbn)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid ISBN format',
                });
            }

            req.body.isbn = cleanIsbn;
        }

        if (originalPrice !== undefined && originalPrice !== '') {
            originalPrice = Number(originalPrice);

            if (Number.isNaN(originalPrice) || !Number.isInteger(originalPrice)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Original price must be an integer',
                });
            }

            if (originalPrice < 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Original price cannot be negative',
                });
            }

            req.body.originalPrice = originalPrice;
        }

        if (sellingPrice !== undefined && sellingPrice !== '') {
            sellingPrice = Number(sellingPrice);

            if (Number.isNaN(sellingPrice) || !Number.isInteger(sellingPrice)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Selling price must be an integer',
                });
            }

            if (sellingPrice < 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Selling price cannot be negative',
                });
            }

            req.body.sellingPrice = sellingPrice;
        }

        if (originalPrice !== undefined && originalPrice !== '' && sellingPrice !== undefined && sellingPrice !== '') {
            if (sellingPrice > originalPrice) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Selling price cannot be greater than original price',
                });
            }
        }

        if (stock !== undefined && stock !== '') {
            stock = Number(stock);

            if (Number.isNaN(stock) || !Number.isInteger(stock)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Stock must be an integer',
                });
            }

            if (stock < 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Stock cannot be negative',
                });
            }

            req.body.stock = stock;
        }

        if (academicDistribution && typeof academicDistribution === 'string') {
            try {
                academicDistribution = JSON.parse(academicDistribution);
                req.body.academicDistribution = academicDistribution;
            } catch (error) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Academic distribution must be valid JSON',
                });
            }
        }

        if (!academicDistribution || !Array.isArray(academicDistribution) || !academicDistribution.length) {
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
        let { isbn, originalPrice, sellingPrice, stock, academicDistribution } = req.body || {};

        if (isbn) {
            const cleanIsbn = isbn.replace(/[-\s]/g, '');
            const isbnRegex = /^(?:\d{9}[\dXx]|\d{13})$/;

            if (!isbnRegex.test(cleanIsbn)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid ISBN format',
                });
            }

            req.body.isbn = cleanIsbn;
        }

        if (originalPrice !== undefined && originalPrice !== '') {
            originalPrice = Number(originalPrice);

            if (Number.isNaN(originalPrice) || !Number.isInteger(originalPrice)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Original price must be an integer',
                });
            }

            if (originalPrice < 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Original price cannot be negative',
                });
            }

            req.body.originalPrice = originalPrice;
        }

        if (sellingPrice !== undefined && sellingPrice !== '') {
            sellingPrice = Number(sellingPrice);

            if (Number.isNaN(sellingPrice) || !Number.isInteger(sellingPrice)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Selling price must be an integer',
                });
            }

            if (sellingPrice < 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Selling price cannot be negative',
                });
            }

            req.body.sellingPrice = sellingPrice;
        }

        const finalOriginalPrice =
            req.body.originalPrice !== undefined && req.body.originalPrice !== '' ? Number(req.body.originalPrice) : undefined;

        const finalSellingPrice =
            req.body.sellingPrice !== undefined && req.body.sellingPrice !== '' ? Number(req.body.sellingPrice) : undefined;

        if (finalOriginalPrice !== undefined && finalSellingPrice !== undefined && finalSellingPrice > finalOriginalPrice) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Selling price cannot be greater than original price',
            });
        }

        if (stock !== undefined && stock !== '') {
            stock = Number(stock);

            if (Number.isNaN(stock) || !Number.isInteger(stock)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Stock must be an integer',
                });
            }

            if (stock < 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Stock cannot be negative',
                });
            }

            req.body.stock = stock;
        }

        if (academicDistribution && typeof academicDistribution === 'string') {
            try {
                academicDistribution = JSON.parse(academicDistribution);
                req.body.academicDistribution = academicDistribution;
            } catch (error) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Academic distribution must be valid JSON',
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
