const mongoose = require('mongoose');
const StudentBook = require('../models/studentBook.model');
const status = require('../utils/statusCodes');
const uploadToImagekit = require('../utils/uploadToImagekit');
const { getImagekitUrl } = require('../utils/imageUrl');

const formatStudentBookImages = (book) => {
    const bookObject = book.toObject ? book.toObject() : book;

    return {
        ...bookObject,
        images: Array.isArray(bookObject.images) ? bookObject.images.map((img) => getImagekitUrl(img)) : [],
    };
};

exports.createStudentBook = async (req, res) => {
    try {
        const userId = req.user.id;

        let uploadedImages = [];

        if (req.files && req.files.length > 0) {
            uploadedImages = await Promise.all(req.files.map((file) => uploadToImagekit(file, '/studentBooks')));
        }

        const imagePaths = uploadedImages.map((image) => image.filePath);

        //console.log('Uploaded images:', imagePaths);

        const studentBook = await StudentBook.create({
            userId,
            title: req.body.title,
            author: req.body.author,
            publisherName: req.body.publisherName || '',
            isbn: req.body.isbn || '',
            bookType: req.body.bookType || 'Old Book',
            language: req.body.language || '',
            edition: req.body.edition || '',
            originalPrice: req.body.originalPrice || 0,
            quantity: Number(req.body.quantity),
            description: req.body.description || '',
            images: imagePaths,
            academicDistribution: req.body.academicDistribution || [],
            userBookStatus: req.body.userBookStatus || 'sell',
            adminStatus: 'pending',
            adminPricePercentage: null,
            adminSuggestedPrice: null,
            adminDescription: '',
            rejectionReason: '',
            saleStatus: 'available',
        });

        return res.status(status.CREATED).json({
            success: true,
            message: 'Student book created successfully',
            data: formatStudentBookImages(studentBook),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getMyStudentBooks = async (req, res) => {
    try {
        const userId = req.user.id;
        const { search, adminStatus, userBookStatus, saleStatus, page, limit } = req.query;

        const filter = {
            userId,
            deletedAt: null,
        };

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { author: { $regex: search, $options: 'i' } },
                { isbn: { $regex: search, $options: 'i' } },
                { publisherName: { $regex: search, $options: 'i' } },
            ];
        }

        if (adminStatus) {
            filter.adminStatus = adminStatus;
        }

        if (userBookStatus) {
            filter.userBookStatus = userBookStatus;
        }

        if (saleStatus) {
            filter.saleStatus = saleStatus;
        }

        const total = await StudentBook.countDocuments(filter);

        let query = StudentBook.find(filter).sort({ createdAt: -1 });

        let pagination = null;

        if (page && limit) {
            const pageNumber = Number(page);
            const limitNumber = Number(limit);
            const skip = (pageNumber - 1) * limitNumber;

            query = query.skip(skip).limit(limitNumber);

            pagination = {
                total,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(total / limitNumber),
            };
        }

        const books = await query;

        const formattedBooks = books.map((book) => ({
            _id: book._id,
            userId: book.userId,
            title: book.title,
            author: book.author,
            publisherName: book.publisherName,
            images: Array.isArray(book.images) ? book.images.map((img) => getImagekitUrl(img)) : [],
            userBookStatus: book.userBookStatus,
            adminStatus: book.adminStatus,
        }));

        return res.status(status.OK).json({
            success: true,
            data: formattedBooks,
            pagination,
            meta: {
                totalBooks: total,
                pendingBooks: await StudentBook.countDocuments({
                    userId,
                    deletedAt: null,
                    adminStatus: 'pending',
                }),
                acceptedBooks: await StudentBook.countDocuments({
                    userId,
                    deletedAt: null,
                    adminStatus: 'accepted',
                }),
                rejectedBooks: await StudentBook.countDocuments({
                    userId,
                    deletedAt: null,
                    adminStatus: 'rejected',
                }),
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getMyStudentBookById = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid student book id',
            });
        }

        const book = await StudentBook.findOne({
            _id: id,
            userId,
            deletedAt: null,
        }).populate({
            path: 'academicDistribution.branchId',
            select: 'name departmentId',
            populate: {
                path: 'departmentId',
                select: 'name collegeId',
                populate: {
                    path: 'collegeId',
                    select: 'name universityId',
                    populate: {
                        path: 'universityId',
                        select: 'name',
                    },
                },
            },
        });

        if (!book) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student book not found',
            });
        }

        // 🔥 Format academic hierarchy
        const formattedAcademic = (book.academicDistribution || []).map((item) => {
            const branch = item.branchId;

            return {
                branchId: branch?._id,
                branchName: branch?.name || item.branchName,

                departmentId: branch?.departmentId?._id,
                departmentName: branch?.departmentId?.name,

                collegeId: branch?.departmentId?.collegeId?._id,
                collegeName: branch?.departmentId?.collegeId?.name,

                universityId: branch?.departmentId?.collegeId?.universityId?._id,
                universityName: branch?.departmentId?.collegeId?.universityId?.name,

                semesters: item.semesters,
            };
        });

        return res.status(status.OK).json({
            success: true,
            data: {
                _id: book._id,
                title: book.title,
                author: book.author,
                publisherName: book.publisherName,
                isbn: book.isbn,
                language: book.language,
                edition: book.edition,
                originalPrice: book.originalPrice,
                quantity: book.quantity,
                description: book.description,
                images: (book.images || []).map((img) => getImagekitUrl(img)),
                userBookStatus: book.userBookStatus,
                adminStatus: book.adminStatus,
                adminPricePercentage: book.adminPricePercentage,
                adminSuggestedPrice: book.adminSuggestedPrice,
                adminDescription: book.adminDescription,
                rejectionReason: book.rejectionReason,
                saleStatus: book.saleStatus,
                academicDistribution: formattedAcademic,
                createdAt: book.createdAt,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updateMyStudentBook = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid student book id',
            });
        }

        const studentBook = await StudentBook.findOne({
            _id: id,
            userId,
            deletedAt: null,
        });

        if (!studentBook) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student book not found',
            });
        }

        if (studentBook.adminStatus !== 'pending') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'You can update book details only when admin status is pending',
            });
        }

        const updateData = {
            title: req.body.title !== undefined ? req.body.title : studentBook.title,
            author: req.body.author !== undefined ? req.body.author : studentBook.author,
            publisherName: req.body.publisherName !== undefined ? req.body.publisherName : studentBook.publisherName,
            isbn: req.body.isbn !== undefined ? req.body.isbn : studentBook.isbn,
            bookType: req.body.bookType !== undefined ? req.body.bookType : studentBook.bookType,
            language: req.body.language !== undefined ? req.body.language : studentBook.language,
            edition: req.body.edition !== undefined ? req.body.edition : studentBook.edition,
            originalPrice: req.body.originalPrice !== undefined ? Number(req.body.originalPrice) : studentBook.originalPrice,
            quantity: req.body.quantity !== undefined ? Number(req.body.quantity) : studentBook.quantity,
            description: req.body.description !== undefined ? req.body.description : studentBook.description,
            academicDistribution:
                req.body.academicDistribution !== undefined ? req.body.academicDistribution : studentBook.academicDistribution,
        };

        if (req.files && req.files.length > 0) {
            const uploadedImages = await Promise.all(req.files.map((file) => uploadToImagekit(file, '/studentBooks')));

            updateData.images = uploadedImages.map((image) => image.filePath);
        }

        const updatedBook = await StudentBook.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Student book updated successfully',
            data: formatStudentBookImages(updatedBook),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.changeMyStudentBookStatus = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { userBookStatus } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid student book id',
            });
        }

        const studentBook = await StudentBook.findOne({
            _id: id,
            userId,
            deletedAt: null,
        });

        if (!studentBook) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student book not found',
            });
        }

        if (studentBook.adminStatus !== 'pending') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'You can change book status only when admin status is pending',
            });
        }

        studentBook.userBookStatus = userBookStatus;
        await studentBook.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Student book status updated successfully',
            data: formatStudentBookImages(studentBook),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.deleteMyStudentBook = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid student book id',
            });
        }

        const studentBook = await StudentBook.findOne({
            _id: id,
            userId,
            deletedAt: null,
        });

        if (!studentBook) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student book not found',
            });
        }

        if (studentBook.adminStatus !== 'pending') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'You can delete book only when admin status is pending',
            });
        }

        studentBook.deletedAt = new Date();
        await studentBook.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Student book deleted successfully',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
