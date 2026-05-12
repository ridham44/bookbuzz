const mongoose = require('mongoose');
const StudentBook = require('../models/studentBook.model');
const StudentBookBundle = require('../models/studentBookBundle.model');
const Cart = require('../models/cart.model');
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

const formatRelation = (relation) => {
    if (!relation) {
        return null;
    }

    return {
        _id: relation._id || relation.id || relation,
        name: relation.name || '',
    };
};

const formatBundleBook = (book) => {
    const formattedBook = formatStudentBookImages(book);
    const university = book.university || formatRelation(book.universityId);
    const college = book.college || formatRelation(book.collegeId);
    const branchSource = book.branch || book.branchId;
    const departmentSource = branchSource?.department || branchSource?.departmentId;

    return {
        ...formattedBook,
        university,
        college,
        branch: branchSource
            ? {
                _id: branchSource._id || branchSource.id || branchSource,
                name: branchSource.name || '',
                department: departmentSource
                    ? {
                        _id: departmentSource._id || departmentSource.id || departmentSource,
                        name: departmentSource.name || '',
                    }
                    : null,
            }
            : null,
        totalPrice: Number(formattedBook.estimatedEarningPrice || 0) * Number(formattedBook.quantity || 0),
    };
};

const calculateBundleSummary = (books = []) => {
    const totalQuantity = books.reduce((sum, book) => sum + Number(book.quantity || 0), 0);
    const totalOriginalPrice = books.reduce(
        (sum, book) => sum + Number(book.originalPrice || 0) * Number(book.quantity || 0),
        0,
    );
    const totalEstimatedEarningPrice = books.reduce(
        (sum, book) => sum + Number(book.estimatedEarningPrice || 0) * Number(book.quantity || 0),
        0,
    );
    const exchangeEnabledBooks = books.filter((book) => book.exchangeEnabled).length;

    return {
        totalBooks: books.length,
        totalQuantity,
        totalOriginalPrice,
        totalEstimatedEarningPrice,
        exchangeEnabledBooks,
        averageEstimatedEarningPrice: totalQuantity > 0 ? totalEstimatedEarningPrice / totalQuantity : 0,
    };
};

const buildBundleResponse = (bundle, books = []) => {
    const formattedBooks = books.map(formatBundleBook);
    const summary = calculateBundleSummary(formattedBooks);

    return {
        _id: bundle._id,
        title: bundle.title || null,
        userBookStatus: bundle.userBookStatus,
        adminStatus: bundle.adminStatus,
        adminPricePercentage: bundle.adminPricePercentage,
        adminSuggestedPrice: bundle.adminSuggestedPrice,
        adminDescription: bundle.adminDescription,
        rejectionReason: bundle.rejectionReason,
        bookIds: Array.isArray(bundle.bookIds) ? bundle.bookIds.map((bookId) => String(bookId)) : [],
        books: formattedBooks,
        summary,
        createdAt: bundle.createdAt,
        updatedAt: bundle.updatedAt,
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

        const isExchangeEnabled = req.body.exchangeEnabled === true || req.body.exchangeEnabled === 'true';

        const studentBook = await StudentBook.create({
            userId,
            title: req.body.title,
            author: req.body.author,
            universityId: req.body.universityId || null,
            collegeId: req.body.collegeId || null,
            branchId: req.body.branchId || null,
            semester: req.body.semester !== undefined ? Number(req.body.semester) : null,
            publisherName: req.body.publisherName || '',
            isbn: req.body.isbn || '',
            bookType: req.body.bookType || 'Old Book',
            language: req.body.language || '',
            edition: req.body.edition || '',
            originalPrice: req.body.originalPrice || 0,
            estimatedEarningPrice:
                req.body.estimatedEarningPrice !== undefined ? Number(req.body.estimatedEarningPrice) : 0,
            quantity: Number(req.body.quantity),
            description: req.body.description || '',
            images: imagePaths,
            academicDistribution: req.body.academicDistribution || [],
            userBookStatus: req.body.userBookStatus || 'sell',
            exchangeEnabled: isExchangeEnabled,
            adminStatus: 'pending',
            adminPricePercentage: null,
            adminSuggestedPrice: null,
            adminDescription: '',
            rejectionReason: '',
            saleStatus: 'available',
        });

        // Populate the created book with details
        const populatedBook = await StudentBook.findById(studentBook._id)
            .populate({
                path: 'universityId',
                select: 'name',
            })
            .populate({
                path: 'collegeId',
                select: 'name',
            })
            .populate({
                path: 'branchId',
                select: 'name departmentId',
                populate: {
                    path: 'departmentId',
                    select: 'name',
                },
            });

        const formattedBook = formatStudentBookImages(populatedBook);
        const bookResponse = {
            ...formattedBook,
            university: populatedBook.universityId
                ? { _id: populatedBook.universityId._id, name: populatedBook.universityId.name }
                : null,
            college: populatedBook.collegeId ? { _id: populatedBook.collegeId._id, name: populatedBook.collegeId.name } : null,
            branch: populatedBook.branchId
                ? {
                    _id: populatedBook.branchId._id,
                    name: populatedBook.branchId.name,
                    department: populatedBook.branchId.departmentId
                        ? { _id: populatedBook.branchId.departmentId._id, name: populatedBook.branchId.departmentId.name }
                        : null,
                }
                : null,
        };

        let cartData = null;

        // If exchange is enabled, automatically add to cart for selling
        if (isExchangeEnabled) {
            let cart = await Cart.findOne({ studentId: userId });

            if (!cart) {
                cart = await Cart.create({ studentId: userId, items: [] });
            }

            // Check if already in cart
            const existingItemIndex = cart.items.findIndex(
                (item) =>
                    String(item.bookId) === String(studentBook._id) &&
                    item.itemType === 'sell' &&
                    item.bookSource === 'student-book',
            );

            if (existingItemIndex === -1) {
                // Add to cart with quantity = all available quantity
                const quantity = Number(req.body.quantity || 1);
                const priceToSnapshot = Number(req.body.estimatedEarningPrice || 0);

                cart.items.push({
                    itemType: 'sell',
                    bookId: studentBook._id,
                    bookSource: 'student-book',
                    quantity,
                    priceSnapshot: priceToSnapshot,
                    buybackPercentageSnapshot: 0,
                });

                await cart.save();
            }

            cartData = {
                message: 'Exchange book automatically added to sell cart',
                quantity: Number(req.body.quantity || 1),
                cartId: cart._id,
            };
        }

        return res.status(status.CREATED).json({
            success: true,
            message: isExchangeEnabled
                ? 'Student book created and added to sell cart successfully'
                : 'Student book created successfully',
            data: {
                book: bookResponse,
                ...(cartData && { cartUpdate: cartData }),
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.createStudentBookBundle = async (req, res) => {
    try {
        const userId = req.user.id;
        const booksPayload = Array.isArray(req.body.books) ? req.body.books : [];
        const files = Array.isArray(req.files) ? req.files : [];
        const bundleTitle = req.body.bundleTitle ? String(req.body.bundleTitle).trim() : '';

        if (!booksPayload.length) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'books is required',
            });
        }

        const createdBooks = [];
        const createdBookIds = [];
        const exchangeItems = [];

        for (const bookPayload of booksPayload) {
            const selectedFiles = (bookPayload.imageIndexes || []).map((index) => files[index]).filter(Boolean);
            const uploadedImages = await Promise.all(selectedFiles.map((file) => uploadToImagekit(file, '/studentBooks')));
            const imagePaths = uploadedImages.map((image) => image.filePath);

            const studentBook = await StudentBook.create({
                userId,
                title: bookPayload.title,
                author: bookPayload.author,
                universityId: bookPayload.universityId,
                collegeId: bookPayload.collegeId,
                branchId: bookPayload.branchId,
                semester: bookPayload.semester,
                publisherName: bookPayload.publisherName,
                isbn: bookPayload.isbn,
                bookType: bookPayload.bookType,
                language: bookPayload.language,
                edition: bookPayload.edition,
                originalPrice: bookPayload.originalPrice,
                estimatedEarningPrice: bookPayload.estimatedEarningPrice,
                quantity: bookPayload.quantity,
                description: bookPayload.description,
                images: imagePaths,
                academicDistribution: bookPayload.academicDistribution,
                userBookStatus: bookPayload.userBookStatus,
                exchangeEnabled: bookPayload.exchangeEnabled,
                adminStatus: 'pending',
                adminPricePercentage: null,
                adminSuggestedPrice: null,
                adminDescription: '',
                rejectionReason: '',
                saleStatus: 'available',
            });

            // Populate the created book with details
            const populatedBook = await StudentBook.findById(studentBook._id)
                .populate({
                    path: 'universityId',
                    select: 'name',
                })
                .populate({
                    path: 'collegeId',
                    select: 'name',
                })
                .populate({
                    path: 'branchId',
                    select: 'name departmentId',
                    populate: {
                        path: 'departmentId',
                        select: 'name',
                    },
                });

            const formattedBook = formatStudentBookImages(populatedBook);
            const bookResponse = {
                ...formattedBook,
                university: populatedBook.universityId
                    ? { _id: populatedBook.universityId._id, name: populatedBook.universityId.name }
                    : null,
                college: populatedBook.collegeId
                    ? { _id: populatedBook.collegeId._id, name: populatedBook.collegeId.name }
                    : null,
                branch: populatedBook.branchId
                    ? {
                        _id: populatedBook.branchId._id,
                        name: populatedBook.branchId.name,
                        department: populatedBook.branchId.departmentId
                            ? { _id: populatedBook.branchId.departmentId._id, name: populatedBook.branchId.departmentId.name }
                            : null,
                    }
                    : null,
                totalPrice: Number(formattedBook.estimatedEarningPrice || 0) * Number(formattedBook.quantity || 0),
            };

            if (bookPayload.exchangeEnabled) {
                exchangeItems.push({
                    bookId: studentBook._id,
                    quantity: Number(bookPayload.quantity || 1),
                    priceSnapshot: Number(bookPayload.estimatedEarningPrice || 0),
                });
            }

            createdBooks.push(bookResponse);
            createdBookIds.push(studentBook._id);
        }

        const createdBundle = await StudentBookBundle.create({
            userId,
            title: bundleTitle,
            userBookStatus: req.body.userBookStatus || 'sell',
            adminStatus: 'pending',
            adminPricePercentage: null,
            adminSuggestedPrice: null,
            adminDescription: '',
            rejectionReason: '',
            bookIds: createdBookIds,
        });

        let cartUpdate = null;

        if (exchangeItems.length > 0) {
            let cart = await Cart.findOne({ studentId: userId });

            if (!cart) {
                cart = await Cart.create({ studentId: userId, items: [] });
            }

            let addedCount = 0;

            for (const exchangeItem of exchangeItems) {
                const existingItemIndex = cart.items.findIndex(
                    (item) =>
                        String(item.bookId) === String(exchangeItem.bookId) &&
                        item.itemType === 'sell' &&
                        item.bookSource === 'student-book',
                );

                if (existingItemIndex === -1) {
                    cart.items.push({
                        itemType: 'sell',
                        bookId: exchangeItem.bookId,
                        bookSource: 'student-book',
                        quantity: exchangeItem.quantity,
                        priceSnapshot: exchangeItem.priceSnapshot,
                        buybackPercentageSnapshot: 0,
                    });
                    addedCount += 1;
                }
            }

            await cart.save();

            cartUpdate = {
                message: 'Exchange-enabled books automatically added to sell cart',
                addedItems: addedCount,
                cartId: cart._id,
            };
        }

        const bundleSummary = calculateBundleSummary(createdBooks);

        return res.status(status.CREATED).json({
            success: true,
            message: 'Student book bundle created successfully',
            data: {
                bundleId: createdBundle._id,
                bundleTitle: createdBundle.title,
                bundle: buildBundleResponse(createdBundle, createdBooks),
                bookIds: createdBookIds,
                totalCreated: createdBooks.length,
                summary: bundleSummary,
                books: createdBooks,
                ...(cartUpdate && { cartUpdate }),
            },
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

        // Get ALL bundled book IDs for this user to ensure they are excluded from the single books list
        const allUserBundles = await StudentBookBundle.find({ userId, deletedAt: null }).select('bookIds');
        const bundledBookIds = allUserBundles
            .flatMap((bundle) => (Array.isArray(bundle.bookIds) ? bundle.bookIds : []))
            .map((id) => String(id))
            .filter(Boolean);

        const bundleFilter = {
            userId,
            deletedAt: null,
        };

        bundleFilter.userBookStatus = { $ne: 'exchange' };

        if (adminStatus) {
            bundleFilter.adminStatus = adminStatus;
        }

        if (userBookStatus) {
            bundleFilter.userBookStatus = userBookStatus;
        }

        const bundles = await StudentBookBundle.find(bundleFilter)
            .sort({ createdAt: -1 })
            .populate({
                path: 'bookIds',
                match: { deletedAt: null },
            });

        const filter = {
            userId,
            deletedAt: null,
        };

        if (bundledBookIds.length > 0) {
            filter._id = { $nin: bundledBookIds };
        }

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

        filter.exchangeEnabled = false;

        const total = await StudentBook.countDocuments(filter);

        let query = StudentBook.find(filter)
            .populate({
                path: 'universityId',
                select: 'name',
            })
            .populate({
                path: 'collegeId',
                select: 'name universityId',
            })
            .populate({
                path: 'branchId',
                select: 'name departmentId',
                populate: {
                    path: 'departmentId',
                    select: 'name collegeId',
                },
            })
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

        const formattedBooks = books.map((book) => {
            const formatted = formatStudentBookImages(book);
            return {
                ...formatted,
                university: book.universityId ? { _id: book.universityId._id, name: book.universityId.name } : null,
                college: book.collegeId ? { _id: book.collegeId._id, name: book.collegeId.name } : null,
                branch: book.branchId
                    ? {
                        _id: book.branchId._id,
                        name: book.branchId.name,
                        department: book.branchId.departmentId
                            ? { _id: book.branchId.departmentId._id, name: book.branchId.departmentId.name }
                            : null,
                    }
                    : null,
            };
        });

        const bundleList = bundles.map((bundle) => ({
            _id: bundle._id,
            title: bundle.title || null,
            totalBooks: Array.isArray(bundle.bookIds) ? bundle.bookIds.length : 0,
            bookIds: Array.isArray(bundle.bookIds) ? bundle.bookIds.map((book) => book?._id || book).filter(Boolean) : [],
            books: Array.isArray(bundle.bookIds)
                ? bundle.bookIds
                      .filter(Boolean)
                      .map((book) => formatStudentBookImages(book))
                : [],
            createdAt: bundle.createdAt,
            updatedAt: bundle.updatedAt,
        }));

        return res.status(status.OK).json({
            success: true,
            data: formattedBooks,
            bundleList,
            pagination,
            meta: {
                totalBooks: total,
                totalBundles: bundleList.length,
                pendingBooks: await StudentBook.countDocuments({
                    userId,
                    deletedAt: null,
                    adminStatus: 'pending',
                    exchangeEnabled: false,
                }),
                acceptedBooks: await StudentBook.countDocuments({
                    userId,
                    deletedAt: null,
                    adminStatus: 'accepted',
                    exchangeEnabled: false,
                }),
                rejectedBooks: await StudentBook.countDocuments({
                    userId,
                    deletedAt: null,
                    adminStatus: 'rejected',
                    exchangeEnabled: false,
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
        })
            .populate({
                path: 'universityId',
                select: 'name',
            })
            .populate({
                path: 'collegeId',
                select: 'name universityId',
            })
            .populate({
                path: 'branchId',
                select: 'name departmentId',
                populate: {
                    path: 'departmentId',
                    select: 'name collegeId',
                    populate: {
                        path: 'collegeId',
                        select: 'name universityId',
                    },
                },
            })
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
                university: book.universityId ? { _id: book.universityId._id, name: book.universityId.name } : null,
                college: book.collegeId ? { _id: book.collegeId._id, name: book.collegeId.name } : null,
                branch: book.branchId
                    ? {
                        _id: book.branchId._id,
                        name: book.branchId.name,
                        department: book.branchId.departmentId
                            ? { _id: book.branchId.departmentId._id, name: book.branchId.departmentId.name }
                            : null,
                    }
                    : null,
                semester: book.semester,
                publisherName: book.publisherName,
                isbn: book.isbn,
                language: book.language,
                edition: book.edition,
                originalPrice: book.originalPrice,
                estimatedEarningPrice: book.estimatedEarningPrice,
                quantity: book.quantity,
                description: book.description,
                images: (book.images || []).map((img) => getImagekitUrl(img)),
                userBookStatus: book.userBookStatus,
                exchangeEnabled: book.exchangeEnabled,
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

exports.getMyStudentBookBundles = async (req, res) => {
    try {
        const userId = req.user.id;

        const bundles = await StudentBookBundle.find({
            userId,
            deletedAt: null,
        })
            .sort({ createdAt: -1 })
            .populate({
                path: 'bookIds',
                match: { deletedAt: null },
                populate: [
                    {
                        path: 'universityId',
                        select: 'name',
                    },
                    {
                        path: 'collegeId',
                        select: 'name',
                    },
                    {
                        path: 'branchId',
                        select: 'name departmentId',
                        populate: {
                            path: 'departmentId',
                            select: 'name',
                        },
                    },
                ],
            });

        const bundleList = bundles.map((bundle) => {
            const bookArray = Array.isArray(bundle.bookIds) ? bundle.bookIds : [];
            return buildBundleResponse(bundle, bookArray);
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Student book bundles fetched successfully',
            data: bundleList,
            meta: {
                totalBundles: bundleList.length,
                totalBooks: bundleList.reduce((sum, bundle) => sum + Number(bundle.summary.totalBooks || 0), 0),
                totalQuantity: bundleList.reduce((sum, bundle) => sum + Number(bundle.summary.totalQuantity || 0), 0),
                totalEstimatedEarningPrice: bundleList.reduce(
                    (sum, bundle) => sum + Number(bundle.summary.totalEstimatedEarningPrice || 0),
                    0,
                ),
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getMyStudentBookBundleById = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid bundle id',
            });
        }

        const bundle = await StudentBookBundle.findOne({
            _id: id,
            userId,
            deletedAt: null,
        }).populate({
            path: 'bookIds',
            match: { deletedAt: null },
            populate: [
                {
                    path: 'universityId',
                    select: 'name',
                },
                {
                    path: 'collegeId',
                    select: 'name',
                },
                {
                    path: 'branchId',
                    select: 'name departmentId',
                    populate: {
                        path: 'departmentId',
                        select: 'name',
                    },
                },
            ],
        });

        if (!bundle) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student book bundle not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            message: 'Student book bundle fetched successfully',
            data: buildBundleResponse(bundle, bundle.bookIds || []),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.changeMyStudentBookBundleStatus = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { userBookStatus } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid bundle id',
            });
        }

        const bundle = await StudentBookBundle.findOne({
            _id: id,
            userId,
            deletedAt: null,
        }).populate({
            path: 'bookIds',
            match: { deletedAt: null },
            populate: [
                {
                    path: 'universityId',
                    select: 'name',
                },
                {
                    path: 'collegeId',
                    select: 'name',
                },
                {
                    path: 'branchId',
                    select: 'name departmentId',
                    populate: {
                        path: 'departmentId',
                        select: 'name',
                    },
                },
            ],
        });

        if (!bundle) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student book bundle not found',
            });
        }

        if (bundle.adminStatus !== 'pending') {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'You can change bundle status only when admin status is pending',
            });
        }

        bundle.userBookStatus = userBookStatus;
        await bundle.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Student book bundle status updated successfully',
            data: buildBundleResponse(bundle, bundle.bookIds || []),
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
            universityId: req.body.universityId !== undefined ? req.body.universityId : studentBook.universityId,
            collegeId: req.body.collegeId !== undefined ? req.body.collegeId : studentBook.collegeId,
            branchId: req.body.branchId !== undefined ? req.body.branchId : studentBook.branchId,
            semester: req.body.semester !== undefined ? Number(req.body.semester) : studentBook.semester,
            publisherName: req.body.publisherName !== undefined ? req.body.publisherName : studentBook.publisherName,
            isbn: req.body.isbn !== undefined ? req.body.isbn : studentBook.isbn,
            bookType: req.body.bookType !== undefined ? req.body.bookType : studentBook.bookType,
            language: req.body.language !== undefined ? req.body.language : studentBook.language,
            edition: req.body.edition !== undefined ? req.body.edition : studentBook.edition,
            originalPrice: req.body.originalPrice !== undefined ? Number(req.body.originalPrice) : studentBook.originalPrice,
            estimatedEarningPrice:
                req.body.estimatedEarningPrice !== undefined
                    ? Number(req.body.estimatedEarningPrice)
                    : studentBook.estimatedEarningPrice,
            quantity: req.body.quantity !== undefined ? Number(req.body.quantity) : studentBook.quantity,
            description: req.body.description !== undefined ? req.body.description : studentBook.description,
            academicDistribution:
                req.body.academicDistribution !== undefined ? req.body.academicDistribution : studentBook.academicDistribution,
            exchangeEnabled:
                req.body.exchangeEnabled !== undefined
                    ? req.body.exchangeEnabled === true || req.body.exchangeEnabled === 'true'
                    : studentBook.exchangeEnabled,
        };

        if (req.files && req.files.length > 0) {
            const uploadedImages = await Promise.all(req.files.map((file) => uploadToImagekit(file, '/studentBooks')));

            updateData.images = uploadedImages.map((image) => image.filePath);
        }

        const updatedBook = await StudentBook.findByIdAndUpdate(id, updateData, {
            returnDocument: 'after',
            runValidators: true,
        })
            .populate({
                path: 'universityId',
                select: 'name',
            })
            .populate({
                path: 'collegeId',
                select: 'name',
            })
            .populate({
                path: 'branchId',
                select: 'name departmentId',
                populate: {
                    path: 'departmentId',
                    select: 'name',
                },
            });

        const formattedBook = formatStudentBookImages(updatedBook);
        const bookResponse = {
            ...formattedBook,
            university: updatedBook.universityId
                ? { _id: updatedBook.universityId._id, name: updatedBook.universityId.name }
                : null,
            college: updatedBook.collegeId
                ? { _id: updatedBook.collegeId._id, name: updatedBook.collegeId.name }
                : null,
            branch: updatedBook.branchId
                ? {
                    _id: updatedBook.branchId._id,
                    name: updatedBook.branchId.name,
                    department: updatedBook.branchId.departmentId
                        ? { _id: updatedBook.branchId.departmentId._id, name: updatedBook.branchId.departmentId.name }
                        : null,
                }
                : null,
        };

        return res.status(status.OK).json({
            success: true,
            message: 'Student book updated successfully',
            data: bookResponse,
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

        const populatedBook = await StudentBook.findById(studentBook._id)
            .populate({
                path: 'universityId',
                select: 'name',
            })
            .populate({
                path: 'collegeId',
                select: 'name',
            })
            .populate({
                path: 'branchId',
                select: 'name departmentId',
                populate: {
                    path: 'departmentId',
                    select: 'name',
                },
            });

        const formattedBook = formatStudentBookImages(populatedBook);
        const bookResponse = {
            ...formattedBook,
            university: populatedBook.universityId
                ? { _id: populatedBook.universityId._id, name: populatedBook.universityId.name }
                : null,
            college: populatedBook.collegeId
                ? { _id: populatedBook.collegeId._id, name: populatedBook.collegeId.name }
                : null,
            branch: populatedBook.branchId
                ? {
                    _id: populatedBook.branchId._id,
                    name: populatedBook.branchId.name,
                    department: populatedBook.branchId.departmentId
                        ? { _id: populatedBook.branchId.departmentId._id, name: populatedBook.branchId.departmentId.name }
                        : null,
                }
                : null,
        };

        return res.status(status.OK).json({
            success: true,
            message: 'Student book status updated successfully',
            data: bookResponse,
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
