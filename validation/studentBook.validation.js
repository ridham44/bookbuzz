const mongoose = require('mongoose');
const status = require('../utils/statusCodes');
const Branch = require('../models/branch.model');
const University = require('../models/university.model');
const College = require('../models/college.model');

const isbnRegex = /^(?:\d{10}|\d{13}|(?:\d[-\s]?){9,12}\d)$/;

const parseBooleanValue = (value) => {
    if (value === true || value === false) {
        return value;
    }

    if (value === 'true') {
        return true;
    }

    if (value === 'false') {
        return false;
    }

    return null;
};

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

const validateAcademicIds = async ({ universityId, collegeId, branchId, semester }) => {
    if (universityId !== undefined && universityId !== null && universityId !== '') {
        if (!mongoose.Types.ObjectId.isValid(universityId)) {
            return { success: false, message: 'Invalid universityId' };
        }

        const university = await University.findById(universityId);
        if (!university || university.deletedAt !== null) {
            return { success: false, message: 'Invalid universityId' };
        }
    }

    if (collegeId !== undefined && collegeId !== null && collegeId !== '') {
        if (!mongoose.Types.ObjectId.isValid(collegeId)) {
            return { success: false, message: 'Invalid collegeId' };
        }

        const college = await College.findById(collegeId);
        if (!college || college.deletedAt !== null) {
            return { success: false, message: 'Invalid collegeId' };
        }
    }

    if (branchId !== undefined && branchId !== null && branchId !== '') {
        if (!mongoose.Types.ObjectId.isValid(branchId)) {
            return { success: false, message: 'Invalid branchId' };
        }

        const branch = await Branch.findById(branchId);
        if (!branch || branch.deletedAt !== null) {
            return { success: false, message: 'Invalid branchId' };
        }
    }

    if (semester !== undefined && semester !== null && semester !== '') {
        if (isNaN(semester) || Number(semester) < 1) {
            return { success: false, message: 'Semester must be a valid positive number' };
        }
    }

    return { success: true };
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
            exchangeEnabled,
            universityId,
            collegeId,
            branchId,
            semester,
            estimatedEarningPrice,
            academicDistribution,
        } = req.body;

        if (!req.body.masterBookId) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'masterBookId is required',
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.body.masterBookId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid masterBookId format',
            });
        }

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

        if (estimatedEarningPrice !== undefined && (isNaN(estimatedEarningPrice) || Number(estimatedEarningPrice) < 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'estimatedEarningPrice must be a valid positive number',
            });
        }

        if (userBookStatus && !['sell', 'not_sell','exchange'].includes(userBookStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'User book status must be either sell or not_sell or exchange',
            });
        }

        if (exchangeEnabled !== undefined && parseBooleanValue(exchangeEnabled) === null) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'exchangeEnabled must be a boolean',
            });
        }

        const academicIdValidation = await validateAcademicIds({ universityId, collegeId, branchId, semester });

        if (!academicIdValidation.success) {
            return res.status(status.BadRequest).json({
                success: false,
                message: academicIdValidation.message,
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
        if (exchangeEnabled !== undefined) {
            req.body.exchangeEnabled = parseBooleanValue(exchangeEnabled);
        }

        if (semester !== undefined && semester !== null && semester !== '') {
            req.body.semester = Number(semester);
        }

        if (estimatedEarningPrice !== undefined) {
            req.body.estimatedEarningPrice = Number(estimatedEarningPrice);
        }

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
            exchangeEnabled,
            universityId,
            collegeId,
            branchId,
            semester,
            estimatedEarningPrice,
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

        if (estimatedEarningPrice !== undefined && (isNaN(estimatedEarningPrice) || Number(estimatedEarningPrice) < 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'estimatedEarningPrice must be a valid positive number',
            });
        }

        if (exchangeEnabled !== undefined && parseBooleanValue(exchangeEnabled) === null) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'exchangeEnabled must be a boolean',
            });
        }

        const academicIdValidation = await validateAcademicIds({ universityId, collegeId, branchId, semester });

        if (!academicIdValidation.success) {
            return res.status(status.BadRequest).json({
                success: false,
                message: academicIdValidation.message,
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

        if (exchangeEnabled !== undefined) {
            req.body.exchangeEnabled = parseBooleanValue(exchangeEnabled);
        }

        if (semester !== undefined && semester !== null && semester !== '') {
            req.body.semester = Number(semester);
        }

        if (estimatedEarningPrice !== undefined) {
            req.body.estimatedEarningPrice = Number(estimatedEarningPrice);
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

        if (!['sell', 'not_sell', 'exchange'].includes(userBookStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'User book status must be either sell, not_sell or exchange',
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

exports.validateCreateStudentBookBundle = async (req, res, next) => {
    try {
        let books = req.body.books;
        const bundleUserBookStatus = req.body.userBookStatus;

        if (!books) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'books is required',
            });
        }

        if (typeof books === 'string') {
            try {
                books = JSON.parse(books);
            } catch (error) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'books must be a valid JSON array',
                });
            }
        }

        if (!Array.isArray(books) || books.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'books must be a non-empty array',
            });
        }

        if (bundleUserBookStatus && !['sell', 'not_sell', 'exchange'].includes(bundleUserBookStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'userBookStatus must be either sell, not_sell or exchange',
            });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'At least one image is required for bundle upload',
            });
        }

        const normalizedBooks = [];

        for (let i = 0; i < books.length; i++) {
            const book = books[i] || {};

            if (!book.masterBookId) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `masterBookId is required for books[${i}]`,
                });
            }

            if (!mongoose.Types.ObjectId.isValid(book.masterBookId)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Invalid masterBookId format for books[${i}]`,
                });
            }

            if (!book.title || !String(book.title).trim()) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `title is required for books[${i}]`,
                });
            }

            if (!book.author || !String(book.author).trim()) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `author is required for books[${i}]`,
                });
            }

            if (book.quantity === undefined || book.quantity === null || isNaN(book.quantity) || Number(book.quantity) < 1) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `quantity must be at least 1 for books[${i}]`,
                });
            }

            if (book.isbn && !isbnRegex.test(String(book.isbn).replace(/[-\s]/g, ''))) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Invalid ISBN format for books[${i}]`,
                });
            }

            if (book.originalPrice !== undefined && (isNaN(book.originalPrice) || Number(book.originalPrice) < 0)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `originalPrice must be a valid positive number for books[${i}]`,
                });
            }

            if (book.estimatedEarningPrice !== undefined && (isNaN(book.estimatedEarningPrice) || Number(book.estimatedEarningPrice) < 0)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `estimatedEarningPrice must be a valid positive number for books[${i}]`,
                });
            }

            if (book.userBookStatus && !['sell', 'not_sell', 'exchange'].includes(book.userBookStatus)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `userBookStatus must be either sell, not_sell or exchange for books[${i}]`,
                });
            }

            const parsedExchangeEnabled =
                book.exchangeEnabled !== undefined ? parseBooleanValue(book.exchangeEnabled) : false;

            if (book.exchangeEnabled !== undefined && parsedExchangeEnabled === null) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `exchangeEnabled must be a boolean for books[${i}]`,
                });
            }

            const academicIdValidation = await validateAcademicIds({
                universityId: book.universityId,
                collegeId: book.collegeId,
                branchId: book.branchId,
                semester: book.semester,
            });

            if (!academicIdValidation.success) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `${academicIdValidation.message} for books[${i}]`,
                });
            }

            const academicValidation = await validateAcademicDistributionData(book.academicDistribution);

            if (!academicValidation.success) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `${academicValidation.message} for books[${i}]`,
                });
            }

            const imageIndexes = Array.isArray(book.imageIndexes) ? book.imageIndexes : [];

            if (!imageIndexes.length) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `imageIndexes is required for books[${i}]`,
                });
            }

            if (imageIndexes.length > 4) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Maximum 4 images are allowed for books[${i}]`,
                });
            }

            const normalizedIndexes = imageIndexes.map(Number);

            if (normalizedIndexes.some((index) => !Number.isInteger(index) || index < 0 || index >= req.files.length)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Invalid imageIndexes for books[${i}]`,
                });
            }

            normalizedBooks.push({
                masterBookId: book.masterBookId,
                title: String(book.title).trim(),
                author: String(book.author).trim(),
                universityId: book.universityId || null,
                collegeId: book.collegeId || null,
                branchId: book.branchId || null,
                semester: book.semester !== undefined && book.semester !== null && book.semester !== '' ? Number(book.semester) : null,
                publisherName: book.publisherName || '',
                isbn: book.isbn || '',
                bookType: book.bookType || 'Old Book',
                language: book.language || '',
                edition: book.edition || '',
                originalPrice: book.originalPrice !== undefined ? Number(book.originalPrice) : 0,
                estimatedEarningPrice:
                    book.estimatedEarningPrice !== undefined ? Number(book.estimatedEarningPrice) : 0,
                quantity: Number(book.quantity),
                description: book.description || '',
                academicDistribution: academicValidation.data,
                userBookStatus: book.userBookStatus || 'sell',
                exchangeEnabled: parsedExchangeEnabled,
                imageIndexes: normalizedIndexes,
            });
        }

        req.body.books = normalizedBooks;
        req.body.userBookStatus = bundleUserBookStatus || 'sell';

        return next();
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.validateChangeStudentBookBundleStatus = (req, res, next) => {
    try {
        const { userBookStatus } = req.body;

        if (!userBookStatus) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'userBookStatus is required',
            });
        }

        if (!['sell', 'not_sell', 'exchange'].includes(userBookStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'User book status must be either sell, not_sell or exchange',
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