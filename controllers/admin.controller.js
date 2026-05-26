const bcrypt = require('bcrypt');
const Admin = require('../models/admin.model');
const { generateToken } = require('../utils/jwt');
const status = require('../utils/statusCodes');
const LogLogin = require('../models/session.model');
const Student = require('../models/student.model');
const TradeOrder = require('../models/tradeOrder.model');
const Cart = require('../models/cart.model');
const Book = require('../models/book.model');
const StudentBook = require('../models/studentBook.model');
const StudentBookBundle = require('../models/studentBookBundle.model');
const SavedBook = require('../models/savedBook.model');
const { getBookImageUrl, getImagekitUrl } = require('../utils/imageUrl');
const mongoose = require('mongoose');

const validateStudentIdOrSend = (studentId, res) => {
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
        res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid student id',
        });
        return false;
    }

    return true;
};

const getStudentOrSend = async (studentId, res) => {
    const student = await Student.findOne({ _id: studentId, deletedAt: null }).select('fullName email phone');

    if (!student) {
        res.status(status.NotFound).json({
            success: false,
            message: 'Student not found',
        });
        return null;
    }

    return student;
};

const formatTradeOrderItem = async (item = {}) => {
    const bookSource = item.bookSource || 'book';
    const bookId = item.bookId && item.bookId._id ? item.bookId._id : item.bookId;
    let book = item.bookId && item.bookId.title ? item.bookId : null;

    if (!book && bookId) {
        if (bookSource === 'student-book') {
            book = await StudentBook.findOne({ _id: bookId, deletedAt: null }).select(
                'title author images estimatedEarningPrice quantity exchangeEnabled adminStatus saleStatus userBookStatus',
            );
        } else {
            book = await Book.findOne({ _id: bookId, deletedAt: null }).select(
                'title author coverImage originalPrice sellingPrice buybackPercentage tradeInEnabled status',
            );
        }
    }

    return {
        ...item,
        bookSource,
        creditType: item.itemType === 'sell' ? (bookSource === 'student-book' ? 'exchange' : 'trade-in') : 'buy',
        book: book
            ? {
                  _id: book._id,
                  title: book.title,
                  author: book.author,
                  originalPrice: Number(book.originalPrice || 0),
                  sellingPrice: bookSource === 'student-book' ? Number(book.estimatedEarningPrice || 0) : Number(book.sellingPrice || 0),
                  exchangeEnabled: Boolean(book.exchangeEnabled || false),
                  tradeInEnabled: Boolean(book.tradeInEnabled || false),
                  adminStatus: book.adminStatus || null,
                  saleStatus: book.saleStatus || null,
                  coverImage:
                      bookSource === 'student-book'
                          ? getImagekitUrl(Array.isArray(book.images) ? book.images[0] : null)
                          : getBookImageUrl(book.coverImage),
              }
            : null,
    };
};

const formatTradeOrderResponse = async (orderDoc) => {
    const o = orderDoc.toObject ? orderDoc.toObject() : orderDoc;
    const buyItems = await Promise.all((o.buyItems || []).map((item) => formatTradeOrderItem({ ...item, itemType: 'buy' })));
    const sellItems = await Promise.all((o.sellItems || []).map((item) => formatTradeOrderItem({ ...item, itemType: 'sell' })));
    const tradeInCredit = Number(
        o.tradeInCredit ||
            sellItems.filter((item) => item.creditType === 'trade-in').reduce((sum, item) => sum + Number(item.lineTotal || 0), 0),
    );
    const exchangeCredit = Number(
        o.exchangeCredit ||
            sellItems.filter((item) => item.creditType === 'exchange').reduce((sum, item) => sum + Number(item.lineTotal || 0), 0),
    );

    return {
        _id: o._id,
        tradeOrderId: o.tradeOrderId,
        studentId: o.studentId?._id || o.studentId || null,
        studentName: o.studentId?.fullName || o.studentId?.name || '',
        studentEmail: o.studentId?.email || '',
        studentPhone: o.studentId?.phone || '',
        addressId: o.addressId || null,
        shippingAddress: o.shippingAddress || null,
        buyItems,
        sellItems,
        buySubtotal: Number(o.buySubtotal || 0),
        tradeInCredit,
        exchangeCredit,
        sellCredit: Number(o.sellCredit || tradeInCredit + exchangeCredit),
        exchangeStatus: o.exchangeStatus || (exchangeCredit > 0 ? 'pending_review' : 'not_required'),
        exchangeReviewNote: o.exchangeReviewNote || '',
        exchangeReviewedAt: o.exchangeReviewedAt || null,
        exchangeReviewedBy: o.exchangeReviewedBy || null,
        exchangeApprovedAmount: Number(o.exchangeApprovedAmount || 0),
        exchangePaidAmount: Number(o.exchangePaidAmount || 0),
        exchangePaidAt: o.exchangePaidAt || null,
        exchangePaymentReference: o.exchangePaymentReference || '',
        payableAmount: Number(o.payableAmount || 0),
        shippingCharge: Number(o.shippingCharge || 0),
        status: o.status,
        notes: o.notes,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
    };
};

exports.register = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        const existing = await Admin.findOne({ email });
        if (existing) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Email already exists',
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const admin = await Admin.create({
            name,
            email,
            password: hashedPassword,
            role: role || 'user',
        });

        return res.status(status.CREATED).json({
            success: true,
            message: 'Registered successfully',
            data: admin,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password, deviceId, deviceType } = req.body;

        const admin = await Admin.findOne({
            email,
            role: 'admin',
            deletedAt: null,
        });

        if (!admin) {
            return res.status(status.Unauthorized).json({
                success: false,
                message: 'Invalid credentials or not an admin',
            });
        }

        const isMatch = await bcrypt.compare(password, admin.password);

        if (!isMatch) {
            return res.status(status.Unauthorized).json({
                success: false,
                message: 'Invalid credentials',
            });
        }

        const isAdmin = admin.role === 'admin';

        const token = generateToken({
            id: admin._id,
            email: admin.email,
            role: admin.role,
            isAdmin,
            deviceId,
        });

        const forwardedFor = req.headers['x-forwarded-for'];
        const realIp = forwardedFor ? forwardedFor.split(',')[0].trim() : req.socket?.remoteAddress || req.ip;

        await LogLogin.create({
            userId: admin._id,
            isAdmin,
            ipAddress: realIp,
            browserDetail: req.headers['user-agent'] || null,
            isLogin: true,
            deviceType: deviceType || 'web',
            deviceId: deviceId || null,
            token,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Admin login successful',
            token,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.logout = async (req, res) => {
    try {
        const logLogin = await LogLogin.findOne({
            userId: new mongoose.Types.ObjectId(req.user.id),
            isLogin: true,
        }).sort({ createdAt: -1 });

        if (!logLogin) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Active login session not found',
            });
        }

        const logoutAt = new Date();
        const diffMs = logoutAt - logLogin.createdAt;

        const totalSeconds = Math.floor(diffMs / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        logLogin.logoutAt = logoutAt;
        logLogin.sessionDuration = `${hours}h ${minutes}m ${seconds}s`;
        logLogin.isLogin = false;

        await logLogin.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Logout successful',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getLogLoginList = async (req, res) => {
    try {
        const { page = 1, limit = 10, isAdmin, isLogin, userId, deviceType, search } = req.query;

        const filter = {};

        if (typeof isAdmin !== 'undefined') {
            filter.isAdmin = isAdmin === 'true';
        }

        if (typeof isLogin !== 'undefined') {
            filter.isLogin = isLogin === 'true';
        }

        if (userId) {
            filter.userId = userId;
        }

        if (deviceType) {
            filter.deviceType = { $regex: deviceType, $options: 'i' };
        }

        if (search) {
            filter.$or = [
                { ipAddress: { $regex: search, $options: 'i' } },
                { browserDetail: { $regex: search, $options: 'i' } },
                { deviceType: { $regex: search, $options: 'i' } },
                { deviceId: { $regex: search, $options: 'i' } },
            ];
        }

        const pageNumber = Number(page);
        const limitNumber = Number(limit);
        const skip = (pageNumber - 1) * limitNumber;

        const total = await LogLogin.countDocuments(filter);

        const data = await LogLogin.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNumber);

        return res.status(status.OK).json({
            success: true,
            message: 'Log login list fetched successfully',
            total,
            page: pageNumber,
            limit: limitNumber,
            data,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
exports.changePassword = async (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body;

        const adminId = req.user.id;

        const admin = await Admin.findOne({
            _id: adminId,
            deletedAt: null,
        });

        if (!admin) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Admin not found',
            });
        }

        const isPasswordMatch = await bcrypt.compare(oldPassword, admin.password);

        if (!isPasswordMatch) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Old password is incorrect',
            });
        }

        if (oldPassword === newPassword) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'New password must be different from old password',
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        admin.password = hashedPassword;
        await admin.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Password changed successfully',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getStudentOrderHistory = async (req, res) => {
    try {
        const { studentId } = req.params;

        if (!validateStudentIdOrSend(studentId, res)) {
            return;
        }

        const student = await getStudentOrSend(studentId, res);
        if (!student) {
            return;
        }

        const orders = await TradeOrder.find({ studentId, deletedAt: null })
            .sort({ createdAt: -1 })
            .populate('addressId', 'label fullName phone addressLine1 addressLine2 city state country pincode isDefault')
            .populate('studentId', 'fullName name email phone');

        const data = await Promise.all(
            orders.map(async (order) => {
                const formatted = await formatTradeOrderResponse(order);
                return {
                    ...formatted,
                    addressId: formatted.addressId
                        ? {
                              _id: formatted.addressId._id,
                              label: formatted.addressId.label,
                              fullName: formatted.addressId.fullName,
                              phone: formatted.addressId.phone,
                              addressLine1: formatted.addressId.addressLine1,
                              addressLine2: formatted.addressId.addressLine2,
                              city: formatted.addressId.city,
                              state: formatted.addressId.state,
                              country: formatted.addressId.country,
                              pincode: formatted.addressId.pincode,
                              isDefault: formatted.addressId.isDefault,
                          }
                        : null,
                };
            }),
        );

        return res.status(status.OK).json({
            success: true,
            student,
            data,
            meta: {
                totalOrders: data.length,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getStudentCartData = async (req, res) => {
    try {
        const { studentId } = req.params;

        if (!validateStudentIdOrSend(studentId, res)) {
            return;
        }

        const student = await getStudentOrSend(studentId, res);
        if (!student) {
            return;
        }

        const cart = await Cart.findOne({ studentId });

        if (!cart) {
            return res.status(status.OK).json({
                success: true,
                student,
                data: {
                    studentId,
                    totalItems: 0,
                    totalBuyItems: 0,
                    totalSellItems: 0,
                    buySubtotal: 0,
                    tradeInCredit: 0,
                    exchangeCredit: 0,
                    sellCredit: 0,
                    payableAmount: 0,
                    items: [],
                },
            });
        }

        const items = await Promise.all(
            (cart.items || []).map(async (item) => {
                const source = item.bookSource || 'book';
                const quantity = Number(item.quantity || 0);
                const unitPrice = Number(item.priceSnapshot || 0);
                let book = null;

                if (source === 'student-book') {
                    book = await StudentBook.findById(item.bookId).select(
                        'title author isbn bookType language edition originalPrice estimatedEarningPrice quantity images exchangeEnabled adminStatus saleStatus',
                    );
                } else {
                    book = await Book.findById(item.bookId).select(
                        'title author isbn bookType language edition originalPrice sellingPrice stock coverImage tradeInEnabled buybackPercentage status',
                    );
                }

                return {
                    itemType: item.itemType,
                    bookSource: source,
                    bookId: book ? book._id : item.bookId,
                    quantity,
                    unitPrice,
                    lineTotal: unitPrice * quantity,
                    book: book
                        ? {
                              _id: book._id,
                              title: book.title,
                              author: book.author,
                              isbn: book.isbn,
                              bookType: book.bookType,
                              language: book.language,
                              edition: book.edition,
                              originalPrice: Number(book.originalPrice || 0),
                              sellingPrice:
                                  source === 'student-book'
                                      ? Number(book.estimatedEarningPrice || 0)
                                      : Number(book.sellingPrice || 0),
                              stock: source === 'student-book' ? Number(book.quantity || 0) : Number(book.stock || 0),
                              exchangeEnabled: Boolean(book.exchangeEnabled || false),
                              tradeInEnabled: Boolean(book.tradeInEnabled || false),
                              adminStatus: book.adminStatus || null,
                              saleStatus: book.saleStatus || null,
                              coverImage:
                                  source === 'student-book'
                                      ? getImagekitUrl(Array.isArray(book.images) ? book.images[0] : null)
                                      : getBookImageUrl(book.coverImage),
                          }
                        : null,
                };
            }),
        );

        const buyItems = items.filter((it) => it.itemType === 'buy');
        const sellItems = items.filter((it) => it.itemType === 'sell');
        const tradeInItems = sellItems.filter((item) => (item.bookSource || 'book') === 'book');
        const exchangeItems = sellItems.filter((item) => (item.bookSource || 'book') === 'student-book');
        const buySubtotal = buyItems.reduce((sum, it) => sum + Number(it.lineTotal || 0), 0);
        const tradeInCredit = tradeInItems.reduce((sum, it) => sum + Number(it.lineTotal || 0), 0);
        const exchangeCredit = exchangeItems.reduce((sum, it) => sum + Number(it.lineTotal || 0), 0);
        const sellCredit = tradeInCredit + exchangeCredit;

        return res.status(status.OK).json({
            success: true,
            student,
            data: {
                _id: cart._id,
                studentId: cart.studentId,
                totalItems: items.reduce((sum, it) => sum + Number(it.quantity || 0), 0),
                totalBuyItems: buyItems.reduce((sum, it) => sum + Number(it.quantity || 0), 0),
                totalSellItems: sellItems.reduce((sum, it) => sum + Number(it.quantity || 0), 0),
                buySubtotal,
                tradeInCredit,
                exchangeCredit,
                sellCredit,
                payableAmount: Math.max(buySubtotal - tradeInCredit, 0),
                items,
                buyItems,
                sellItems,
                tradeInItems,
                exchangeItems,
                createdAt: cart.createdAt,
                updatedAt: cart.updatedAt,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getStudentSellingHistory = async (req, res) => {
    try {
        const { studentId } = req.params;

        if (!validateStudentIdOrSend(studentId, res)) {
            return;
        }

        const student = await getStudentOrSend(studentId, res);
        if (!student) {
            return;
        }

        const books = await StudentBook.find({ userId: studentId, deletedAt: null }).sort({ createdAt: -1 });

        const bundles = await StudentBookBundle.find({ userId: studentId, deletedAt: null })
            .sort({ createdAt: -1 })
            .populate({
                path: 'bookIds',
                match: { deletedAt: null },
            });

        const formattedBooks = books.map((book) => ({
            _id: book._id,
            title: book.title,
            author: book.author,
            quantity: book.quantity,
            estimatedEarningPrice: book.estimatedEarningPrice,
            totalPrice: Number(book.estimatedEarningPrice || 0) * Number(book.quantity || 0),
            userBookStatus: book.userBookStatus,
            adminStatus: book.adminStatus,
            saleStatus: book.saleStatus,
            exchangeEnabled: book.exchangeEnabled,
            images: Array.isArray(book.images) ? book.images.map((img) => getImagekitUrl(img)) : [],
            createdAt: book.createdAt,
            updatedAt: book.updatedAt,
        }));

        const formattedBundles = bundles.map((bundle) => ({
            _id: bundle._id,
            title: bundle.title,
            userBookStatus: bundle.userBookStatus,
            adminStatus: bundle.adminStatus,
            adminPricePercentage: bundle.adminPricePercentage,
            adminSuggestedPrice: bundle.adminSuggestedPrice,
            adminDescription: bundle.adminDescription,
            rejectionReason: bundle.rejectionReason,
            totalBooks: Array.isArray(bundle.bookIds) ? bundle.bookIds.length : 0,
            books: Array.isArray(bundle.bookIds)
                ? bundle.bookIds.map((book) => ({
                      _id: book._id,
                      title: book.title,
                      author: book.author,
                      quantity: book.quantity,
                      estimatedEarningPrice: book.estimatedEarningPrice,
                      totalPrice: Number(book.estimatedEarningPrice || 0) * Number(book.quantity || 0),
                      userBookStatus: book.userBookStatus,
                      adminStatus: book.adminStatus,
                      saleStatus: book.saleStatus,
                      images: Array.isArray(book.images) ? book.images.map((img) => getImagekitUrl(img)) : [],
                  }))
                : [],
            createdAt: bundle.createdAt,
            updatedAt: bundle.updatedAt,
        }));

        return res.status(status.OK).json({
            success: true,
            student,
            data: {
                books: formattedBooks,
                bundles: formattedBundles,
            },
            meta: {
                totalBooks: formattedBooks.length,
                totalBundles: formattedBundles.length,
                availableBooks: formattedBooks.filter((book) => book.saleStatus === 'available').length,
                partiallySoldBooks: formattedBooks.filter((book) => book.saleStatus === 'partially_sold').length,
                soldBooks: formattedBooks.filter((book) => book.saleStatus === 'sold').length,
                pendingBooks: formattedBooks.filter((book) => book.adminStatus === 'pending').length,
                acceptedBooks: formattedBooks.filter((book) => book.adminStatus === 'accepted').length,
                rejectedBooks: formattedBooks.filter((book) => book.adminStatus === 'rejected').length,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getStudentSavedBooks = async (req, res) => {
    try {
        const { studentId } = req.params;

        if (!validateStudentIdOrSend(studentId, res)) {
            return;
        }

        const student = await getStudentOrSend(studentId, res);
        if (!student) {
            return;
        }

        const saved = await SavedBook.find({ studentId, deletedAt: null })
            .sort({ createdAt: -1 })
            .populate('bookId', 'title author sellingPrice coverImage');

        const data = saved.map((s) => ({
            _id: s._id,
            bookId: s.bookId ? s.bookId._id : null,
            title: s.bookId ? s.bookId.title : null,
            author: s.bookId ? s.bookId.author : null,
            sellingPrice: s.bookId ? s.bookId.sellingPrice : null,
            coverImage: s.bookId ? getImagekitUrl(s.bookId.coverImage) : null,
            savedAt: s.createdAt,
        }));

        return res.status(status.OK).json({
            success: true,
            student,
            data,
            meta: {
                totalSavedBooks: data.length,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getOrders = async (req, res) => {
    try {
        const { page = 1, limit = 10, studentId, status: orderStatus, exchangeStatus, search, hasExchange } = req.query;
        const filter = {
            deletedAt: null,
        };

        if (studentId) {
            if (!validateStudentIdOrSend(studentId, res)) {
                return;
            }
            filter.studentId = studentId;
        }

        if (orderStatus) {
            filter.status = orderStatus;
        }

        if (exchangeStatus) {
            filter.exchangeStatus = exchangeStatus;
        }

        if (search) {
            filter.tradeOrderId = { $regex: search, $options: 'i' };
        }

        if (hasExchange === 'true') {
            filter.exchangeCredit = { $gt: 0 };
        }

        const pageNumber = Number(page);
        const limitNumber = Number(limit);
        const skip = (pageNumber - 1) * limitNumber;

        const total = await TradeOrder.countDocuments(filter);
        const orders = await TradeOrder.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNumber)
            .populate('studentId', 'fullName name email phone')
            .populate('addressId', 'label fullName phone addressLine1 addressLine2 city state country pincode isDefault');

        const data = await Promise.all(
            orders.map(async (order) => {
                const formatted = await formatTradeOrderResponse(order);
                return {
                    ...formatted,
                    addressId: formatted.addressId
                        ? {
                              _id: formatted.addressId._id,
                              label: formatted.addressId.label,
                              fullName: formatted.addressId.fullName,
                              phone: formatted.addressId.phone,
                              addressLine1: formatted.addressId.addressLine1,
                              addressLine2: formatted.addressId.addressLine2,
                              city: formatted.addressId.city,
                              state: formatted.addressId.state,
                              country: formatted.addressId.country,
                              pincode: formatted.addressId.pincode,
                              isDefault: formatted.addressId.isDefault,
                          }
                        : null,
                };
            }),
        );

        return res.status(status.OK).json({
            success: true,
            data,
            pagination: {
                total,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(total / limitNumber),
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({ success: false, message: 'Invalid order id' });
        }

        const order = await TradeOrder.findOne({ _id: id, deletedAt: null })
            .populate('studentId', 'fullName name email phone')
            .populate('addressId', 'label fullName phone addressLine1 addressLine2 city state country pincode isDefault');

        if (!order) {
            return res.status(status.NotFound).json({ success: false, message: 'Order not found' });
        }

        const data = await formatTradeOrderResponse(order);

        return res.status(status.OK).json({ success: true, data });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.updateOrderExchangeStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { exchangeStatus, exchangeReviewNote, exchangeApprovedAmount, exchangePaidAmount, exchangePaymentReference } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({ success: false, message: 'Invalid order id' });
        }

        if (!['approved', 'rejected', 'paid'].includes(exchangeStatus)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'exchangeStatus must be approved, rejected, or paid',
            });
        }

        const order = await TradeOrder.findOne({ _id: id, deletedAt: null });

        if (!order) {
            return res.status(status.NotFound).json({ success: false, message: 'Order not found' });
        }

        const derivedExchangeCredit = Number(
            order.exchangeCredit ||
                (Array.isArray(order.sellItems)
                    ? order.sellItems
                          .filter((item) => (item.bookSource || 'book') === 'student-book' || item.creditType === 'exchange')
                          .reduce((sum, item) => sum + Number(item.lineTotal || 0), 0)
                    : 0),
        );

        if (derivedExchangeCredit <= 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'This order does not contain any exchange credit',
            });
        }

        const updateData = {
            exchangeStatus,
            exchangeReviewNote: exchangeReviewNote || '',
            exchangeReviewedBy: req.user.id,
            exchangeReviewedAt: new Date(),
        };

        if (exchangeStatus === 'approved') {
            updateData.exchangeApprovedAmount =
                exchangeApprovedAmount !== undefined && exchangeApprovedAmount !== null && exchangeApprovedAmount !== ''
                    ? Number(exchangeApprovedAmount)
                    : derivedExchangeCredit;
            updateData.exchangePaidAmount = 0;
            updateData.exchangePaidAt = null;
            updateData.exchangePaymentReference = exchangePaymentReference || '';
        }

        if (exchangeStatus === 'paid') {
            updateData.exchangeApprovedAmount = Number(order.exchangeApprovedAmount || derivedExchangeCredit || 0);
            updateData.exchangePaidAmount =
                exchangePaidAmount !== undefined && exchangePaidAmount !== null && exchangePaidAmount !== ''
                    ? Number(exchangePaidAmount)
                    : Number(order.exchangeApprovedAmount || derivedExchangeCredit || 0);
            updateData.exchangePaidAt = new Date();
            updateData.exchangePaymentReference = exchangePaymentReference || order.exchangePaymentReference || '';
        }

        if (exchangeStatus === 'rejected') {
            updateData.exchangeApprovedAmount = 0;
            updateData.exchangePaidAmount = 0;
            updateData.exchangePaidAt = null;
            updateData.exchangePaymentReference = '';
        }

        const updatedOrder = await TradeOrder.findByIdAndUpdate(id, updateData, {
            returnDocument: 'after',
            runValidators: true,
        })
            .populate('studentId', 'fullName name email phone')
            .populate('addressId', 'label fullName phone addressLine1 addressLine2 city state country pincode isDefault');

        // 🔔 Notify the student about the exchange status update
        try {
            const Notification = require('../models/notification.model');
            const { sendNotification } = require('../utils/socket');

            const statusText = exchangeStatus.toUpperCase();
            const notifTitle = `Exchange Request Update: ${statusText}`;
            
            let notifMessage = `Your order ${updatedOrder.tradeOrderId} exchange status has been updated to "${exchangeStatus}".`;
            if (updateData.exchangeReviewNote) {
                notifMessage += ` Note: "${updateData.exchangeReviewNote}".`;
            }
            if (exchangeStatus === 'approved') {
                notifMessage += ` Approved Credit: ₹${updateData.exchangeApprovedAmount || 0}.`;
            } else if (exchangeStatus === 'paid') {
                notifMessage += ` Paid Amount: ₹${updateData.exchangePaidAmount || 0}. Ref: ${updateData.exchangePaymentReference || 'N/A'}.`;
            } else if (exchangeStatus === 'rejected') {
                notifMessage += ` Your request was not approved.`;
            }

            const notif = new Notification({
                type: 'order_status_change',
                target: 'student',
                studentId: updatedOrder.studentId?._id || updatedOrder.studentId,
                title: notifTitle,
                message: notifMessage,
            });
            await notif.save();
            console.log('✅ Exchange status update notification sent to student:', notif._id);
        } catch (notifErr) {
            console.error('❌ Failed to create exchange status update notification:', notifErr);
        }

        const data = await formatTradeOrderResponse(updatedOrder);

        return res.status(status.OK).json({ success: true, message: 'Exchange status updated successfully', data });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};
