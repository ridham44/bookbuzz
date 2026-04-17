const mongoose = require('mongoose');
const status = require('../utils/statusCodes');
const Branch = require('../models/branch.model');

const isbnRegex = /^(?:\d{10}|\d{13}|(?:\d[-\s]?){9,12}\d)$/;

const parseAcademicDistribution = (academicDistribution) => {
    if (!academicDistribution) {
        return [];
    }

    if (typeof academicDistribution === 'string') {
        try {
            return JSON.parse(academicDistribution);
        } catch (error) {
            return null;
        }
    }

    if (Array.isArray(academicDistribution)) {
        return academicDistribution;
    }

    return null;
};

const validateAcademicDistributionData = async (academicDistribution) => {
    if (!academicDistribution) {
        return { success: true, data: [] };
    }

    const parsedAcademicDistribution = parseAcademicDistribution(academicDistribution);

    if (parsedAcademicDistribution === null) {
        return {
            success: false,
            message: 'academicDistribution must be a valid array',
        };
    }

    if (!Array.isArray(parsedAcademicDistribution)) {
        return {
            success: false,
            message: 'academicDistribution must be an array',
        };
    }

    const processedDistribution = [];
    const branchSet = new Set();

    for (const item of parsedAcademicDistribution) {
        if (!item.branchId || !mongoose.Types.ObjectId.isValid(item.branchId)) {
            return {
                success: false,
                message: 'Invalid branchId in academicDistribution',
            };
        }

        if (branchSet.has(item.branchId.toString())) {
            return {
                success: false,
                message: 'Duplicate branchId in academicDistribution',
            };
        }

        branchSet.add(item.branchId.toString());

        const branch = await Branch.findById(item.branchId);

        if (!branch || branch.deletedAt !== null) {
            return {
                success: false,
                message: 'Invalid branchId in academicDistribution',
            };
        }

        let semesters = [];

        if (item.semesters !== undefined) {
            if (!Array.isArray(item.semesters)) {
                return {
                    success: false,
                    message: 'Semesters must be an array',
                };
            }

            const invalidSemester = item.semesters.some(
                (sem) => !Number.isInteger(Number(sem)) || Number(sem) < 1 || Number(sem) > branch.duration,
            );

            if (invalidSemester) {
                return {
                    success: false,
                    message: `Semester must be between 1 and ${branch.duration} for branch ${branch.name}`,
                };
            }

            semesters = item.semesters.map(Number);
        }

        processedDistribution.push({
            branchId: branch._id,
            branchName: branch.name,
            semesters,
        });
    }

    return {
        success: true,
        data: processedDistribution,
    };
};

exports.validateCreateStudentBook = async (req, res, next) => {
    try {
        const {
            title,
            author,
            publisherName,
            isbn,
            bookType,
            language,
            edition,
            originalPrice,
            quantity,
            description,
            userBookStatus,
            academicDistribution,
        } = req.body;

        if (!title || !title.trim()) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Title is required',
            });
        }

        if (!author || !author.trim()) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Author is required',
            });
        }

        if (publisherName && typeof publisherName !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Publisher name must be a string',
            });
        }

        if (isbn && !isbnRegex.test(isbn.replace(/[-\s]/g, ''))) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid ISBN format',
            });
        }

        if (bookType && typeof bookType !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Book type must be a string',
            });
        }

        if (language && typeof language !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Language must be a string',
            });
        }

        if (edition && typeof edition !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Edition must be a string',
            });
        }

        if (originalPrice !== undefined && (isNaN(originalPrice) || Number(originalPrice) < 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Original price must be a valid positive number',
            });
        }

        if (quantity === undefined || quantity === null || isNaN(quantity) || Number(quantity) < 1) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Quantity must be at least 1',
            });
        }

        if (description && typeof description !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Description must be a string',
            });
        }

        if (userBookStatus && !['sell', 'not_sell'].includes(userBookStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'User book status must be either sell or not_sell',
            });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'At least one image is required',
            });
        }

        if (req.files.length > 4) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Maximum 4 images are allowed',
            });
        }

        const academicValidation = await validateAcademicDistributionData(academicDistribution);

        if (!academicValidation.success) {
            return res.status(status.BadRequest).json({
                success: false,
                message: academicValidation.message,
            });
        }

        req.body.academicDistribution = academicValidation.data;

        return next();
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.validateUpdateStudentBook = async (req, res, next) => {
    try {
        const {
            title,
            author,
            publisherName,
            isbn,
            bookType,
            language,
            edition,
            originalPrice,
            quantity,
            description,
            academicDistribution,
        } = req.body;

        if (title !== undefined && !String(title).trim()) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Title cannot be empty',
            });
        }

        if (author !== undefined && !String(author).trim()) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Author cannot be empty',
            });
        }

        if (publisherName !== undefined && typeof publisherName !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Publisher name must be a string',
            });
        }

        if (isbn && !isbnRegex.test(isbn.replace(/[-\s]/g, ''))) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid ISBN format',
            });
        }

        if (bookType !== undefined && typeof bookType !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Book type must be a string',
            });
        }

        if (language !== undefined && typeof language !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Language must be a string',
            });
        }

        if (edition !== undefined && typeof edition !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Edition must be a string',
            });
        }

        if (originalPrice !== undefined && (isNaN(originalPrice) || Number(originalPrice) < 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Original price must be a valid positive number',
            });
        }

        if (quantity !== undefined && (isNaN(quantity) || Number(quantity) < 1)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Quantity must be at least 1',
            });
        }

        if (description !== undefined && typeof description !== 'string') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Description must be a string',
            });
        }

        if (req.files && req.files.length > 4) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Maximum 4 images are allowed',
            });
        }

        const academicValidation = await validateAcademicDistributionData(academicDistribution);

        if (!academicValidation.success) {
            return res.status(status.BadRequest).json({
                success: false,
                message: academicValidation.message,
            });
        }

        if (academicDistribution !== undefined) {
            req.body.academicDistribution = academicValidation.data;
        }

        return next();
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.validateChangeStudentBookStatus = (req, res, next) => {
    try {
        const { userBookStatus } = req.body;

        if (!userBookStatus) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'userBookStatus is required',
            });
        }

        if (!['sell', 'not_sell'].includes(userBookStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'User book status must be either sell or not_sell',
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