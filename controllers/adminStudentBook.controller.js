const mongoose = require('mongoose');
const StudentBook = require('../models/studentBook.model');
const status = require('../utils/statusCodes');
const { getImagekitUrl } = require('../utils/imageUrl');

const formatStudentBookList = (book) => {
    return {
        _id: book._id,
        userId: book.userId?._id || book.userId,
        userName: book.userId?.fullName || book.userId?.name || '',
        userEmail: book.userId?.email || '',
        userPhone: book.userId?.phone || '',
        title: book.title,
        author: book.author,
        publisherName: book.publisherName,
        images: Array.isArray(book.images) ? book.images.map((img) => getImagekitUrl(img)) : [],
        userBookStatus: book.userBookStatus,
        adminStatus: book.adminStatus,
    };
};

exports.getAllStudentBooksForAdmin = async (req, res) => {
    try {
        const { search, adminStatus, userBookStatus, saleStatus, page, limit } = req.query;

        const filter = {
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

        let query = StudentBook.find(filter)
            .populate('userId', 'fullName name email phone')
            .sort({ createdAt: -1 });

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

        return res.status(status.OK).json({
            success: true,
            data: books.map((book) => formatStudentBookList(book)),
            pagination,
            meta: {
                totalBooks: total,
                pendingBooks: await StudentBook.countDocuments({ deletedAt: null, adminStatus: 'pending' }),
                acceptedBooks: await StudentBook.countDocuments({ deletedAt: null, adminStatus: 'accepted' }),
                rejectedBooks: await StudentBook.countDocuments({ deletedAt: null, adminStatus: 'rejected' }),
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getStudentBookByIdForAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid student book id',
            });
        }

        const book = await StudentBook.findOne({
            _id: id,
            deletedAt: null,
        })
            .populate('userId', 'fullName name email phone')
            .populate({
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

        const formattedAcademicDistribution = (book.academicDistribution || []).map((item) => {
            const branch = item.branchId;

            return {
                branchId: branch?._id || item.branchId,
                branchName: branch?.name || item.branchName || '',
                departmentId: branch?.departmentId?._id || null,
                departmentName: branch?.departmentId?.name || '',
                collegeId: branch?.departmentId?.collegeId?._id || null,
                collegeName: branch?.departmentId?.collegeId?.name || '',
                universityId: branch?.departmentId?.collegeId?.universityId?._id || null,
                universityName: branch?.departmentId?.collegeId?.universityId?.name || '',
                semesters: item.semesters || [],
            };
        });

        return res.status(status.OK).json({
            success: true,
            data: {
                _id: book._id,
                userId: book.userId?._id || book.userId,
                userName: book.userId?.fullName || book.userId?.name || '',
                userEmail: book.userId?.email || '',
                userPhone: book.userId?.phone || '',
                title: book.title,
                author: book.author,
                publisherName: book.publisherName,
                isbn: book.isbn,
                bookType: book.bookType,
                language: book.language,
                edition: book.edition,
                originalPrice: book.originalPrice,
                quantity: book.quantity,
                description: book.description,
                images: Array.isArray(book.images) ? book.images.map((img) => getImagekitUrl(img)) : [],
                userBookStatus: book.userBookStatus,
                adminStatus: book.adminStatus,
                adminPricePercentage: book.adminPricePercentage,
                adminSuggestedPrice: book.adminSuggestedPrice,
                adminDescription: book.adminDescription,
                rejectionReason: book.rejectionReason,
                saleStatus: book.saleStatus,
                academicDistribution: formattedAcademicDistribution,
                createdAt: book.createdAt,
                updatedAt: book.updatedAt,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.reviewStudentBook = async (req, res) => {
    try {
        const { id } = req.params;
        const { adminStatus, adminPricePercentage, adminSuggestedPrice, adminDescription, rejectionReason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid student book id',
            });
        }

        const studentBook = await StudentBook.findOne({
            _id: id,
            deletedAt: null,
        });

        if (!studentBook) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student book not found',
            });
        }

        if (studentBook.userBookStatus === 'not_sell') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Cannot review this book because the student has marked it as not for sale',
            });
        }

        const updateData = {
            adminStatus,
            adminDescription: adminDescription || '',
            rejectionReason: rejectionReason || '',
        };

        if (adminStatus === 'accepted') {
            updateData.rejectionReason = '';

            if (adminPricePercentage !== undefined && adminPricePercentage !== null && adminPricePercentage !== '') {
                updateData.adminPricePercentage = Number(adminPricePercentage);
            }

            if (adminSuggestedPrice !== undefined && adminSuggestedPrice !== null && adminSuggestedPrice !== '') {
                updateData.adminSuggestedPrice = Number(adminSuggestedPrice);
            } else if (
                updateData.adminPricePercentage !== undefined &&
                studentBook.originalPrice !== undefined &&
                studentBook.originalPrice !== null
            ) {
                updateData.adminSuggestedPrice =
                    (Number(studentBook.originalPrice) * Number(updateData.adminPricePercentage)) / 100;
            }
        }

        if (adminStatus === 'rejected') {
            updateData.adminPricePercentage = null;
            updateData.adminSuggestedPrice = null;
        }

        const updatedBook = await StudentBook.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true,
        }).populate('userId', 'fullName name email phone');

        return res.status(status.OK).json({
            success: true,
            message: `Student book ${adminStatus} successfully`,
            data: {
                _id: updatedBook._id,
                userId: updatedBook.userId?._id || updatedBook.userId,
                userName: updatedBook.userId?.fullName || updatedBook.userId?.name || '',
                title: updatedBook.title,
                author: updatedBook.author,
                publisherName: updatedBook.publisherName,
                images: Array.isArray(updatedBook.images)
                    ? updatedBook.images.map((img) => getImagekitUrl(img))
                    : [],
                userBookStatus: updatedBook.userBookStatus,
                adminStatus: updatedBook.adminStatus,
                adminPricePercentage: updatedBook.adminPricePercentage,
                adminSuggestedPrice: updatedBook.adminSuggestedPrice,
                adminDescription: updatedBook.adminDescription,
                rejectionReason: updatedBook.rejectionReason,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};