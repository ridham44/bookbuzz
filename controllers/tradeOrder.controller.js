const mongoose = require('mongoose');

const TradeOrder = require('../models/tradeOrder.model');
const Cart = require('../models/cart.model');
const Book = require('../models/book.model');
const StudentBook = require('../models/studentBook.model');
const StudentBookBundle = require('../models/studentBookBundle.model');
const Branch = require('../models/branch.model');
const Department = require('../models/department.model');
const College = require('../models/college.model');
const University = require('../models/university.model');
const status = require('../utils/statusCodes');
const { getBookImageUrl, getImagekitUrl } = require('../utils/imageUrl');

const enrichAcademicDistribution = async (academicDistribution = []) => {
    const academic = Array.isArray(academicDistribution) ? academicDistribution : [];
    if (!academic.length) {
        return [];
    }

    const branchIds = [...new Set(academic.map((d) => String(d.branchId)).filter(Boolean))];
    const branches = await Branch.find({ _id: { $in: branchIds }, deletedAt: null });
    const departmentIds = [...new Set(branches.map((b) => String(b.departmentId)).filter(Boolean))];
    const departments = await Department.find({ _id: { $in: departmentIds }, deletedAt: null });
    const collegeIds = [...new Set(departments.map((d) => String(d.collegeId)).filter(Boolean))];
    const colleges = await College.find({ _id: { $in: collegeIds }, deletedAt: null });
    const universityIds = [...new Set(colleges.map((c) => String(c.universityId)).filter(Boolean))];
    const universities = await University.find({ _id: { $in: universityIds }, deletedAt: null });

    const branchMap = new Map(branches.map((branch) => [String(branch._id), branch]));
    const departmentMap = new Map(departments.map((department) => [String(department._id), department]));
    const collegeMap = new Map(colleges.map((college) => [String(college._id), college]));
    const universityMap = new Map(universities.map((university) => [String(university._id), university]));

    return academic.map((dist) => {
        const branch = branchMap.get(String(dist.branchId)) || {};
        const department = departmentMap.get(String(branch.departmentId)) || {};
        const college = collegeMap.get(String(department.collegeId)) || {};
        const university = universityMap.get(String(college.universityId)) || {};

        return {
            branchId: dist.branchId,
            branchName: branch.name || null,
            departmentId: department._id || null,
            departmentName: department.name || null,
            collegeId: college._id || null,
            collegeName: college.name || null,
            universityId: university._id || null,
            universityName: university.name || null,
            semesters: Array.isArray(dist.semesters) ? dist.semesters : [],
        };
    });
};

const buildEnrichedBook = async (bookDoc) => {
    if (!bookDoc) {
        return null;
    }

    const book = bookDoc.toObject ? bookDoc.toObject() : bookDoc;

    return {
        ...book,
        coverImage: getBookImageUrl(book.coverImage),
        academicDistribution: await enrichAcademicDistribution(book.academicDistribution || []),
    };
};

const buildEnrichedBundle = async (bundleDoc) => {
    if (!bundleDoc) {
        return null;
    }

    const bundle = bundleDoc.toObject ? bundleDoc.toObject() : bundleDoc;
    const books = await Book.find({
        _id: { $in: Array.isArray(bundle.bookIds) ? bundle.bookIds : [] },
        deletedAt: null,
    }).select('title author publisherId publisherName isbn bookType language edition originalPrice sellingPrice buybackPercentage tradeInEnabled stock coverImage status academicDistribution createdAt updatedAt');

    return {
        _id: bundle._id,
        title: bundle.title,
        bundleType: bundle.bundleType,
        bundleImage: getImagekitUrl(bundle.bundleImage),
        bundleOriginalPrice: bundle.bundleOriginalPrice,
        bundleSellingPrice: bundle.bundleSellingPrice,
        totalBooks: Array.isArray(bundle.bookIds) ? bundle.bookIds.length : 0,
        bookIds: Array.isArray(bundle.bookIds) ? bundle.bookIds : [],
        academicDistribution: await enrichAcademicDistribution(bundle.academicDistribution || []),
        userBookStatus: bundle.userBookStatus,
        adminStatus: bundle.adminStatus,
        createdByAdminName: bundle.createdByAdminName,
        createdAt: bundle.createdAt,
        updatedAt: bundle.updatedAt,
        books: await Promise.all(books.map((book) => buildEnrichedBook(book))),
    };
};

const formatTradeOrderItem = async (item = {}) => {
    const bookSource = item.bookSource || 'book';
    const bookId = item.bookId && item.bookId._id ? item.bookId._id : item.bookId;
    const bundleId = item.bundleId && item.bundleId._id ? item.bundleId._id : item.bundleId || null;
    let book = item.bookId && item.bookId.title ? item.bookId : null;
    let bundleDetails = null;

    if (!book && bookId) {
        if (bookSource === 'student-book') {
            book = await StudentBook.findOne({ _id: bookId, deletedAt: null }).select(
                'title author images estimatedEarningPrice quantity exchangeEnabled adminStatus saleStatus',
            );
        } else if (bookSource === 'bundle') {
            const bundleDoc = await StudentBookBundle.findOne({ _id: bundleId || bookId, deletedAt: null });
            bundleDetails = await buildEnrichedBundle(bundleDoc);
            book = bundleDetails;
        } else {
            book = await Book.findOne({ _id: bookId, deletedAt: null }).select(
                'title author coverImage originalPrice sellingPrice buybackPercentage tradeInEnabled status',
            );
        }
    }

    return {
        ...item,
        bundleId: bundleId,
        bookSource,
        creditType: item.itemType === 'sell' ? (bookSource === 'student-book' ? 'exchange' : 'trade-in') : 'buy',
        bundleDetails: bundleDetails,
        book: book
            ? {
                  _id: book._id,
                  title: book.title,
                  author: book.author,
                  originalPrice: Number(book.originalPrice || 0),
                          sellingPrice:
                              bookSource === 'student-book'
                                  ? Number(book.estimatedEarningPrice || 0)
                                  : Number(book.sellingPrice || item.unitPrice || 0),
                  exchangeEnabled: Boolean(book.exchangeEnabled || false),
                  tradeInEnabled: Boolean(book.tradeInEnabled || false),
                  adminStatus: book.adminStatus || null,
                  saleStatus: book.saleStatus || null,
                          bundleBooks:
                              bookSource === 'bundle'
                                  ? Array.isArray(book.books)
                                      ? book.books
                                      : Array.isArray(item.bundleBooks)
                                      ? item.bundleBooks
                                      : undefined
                                  : undefined,
                  bundleImage: book.bundleImage || null,
                  bundleType: book.bundleType || null,
                  bundleOriginalPrice: book.bundleOriginalPrice || null,
                  bundleSellingPrice: book.bundleSellingPrice || null,
                  coverImage:
                      bookSource === 'student-book'
                          ? getImagekitUrl(Array.isArray(book.images) ? book.images[0] : null)
                                  : bookSource === 'bundle'
                                  ? getImagekitUrl(book.bundleImage || null) || getBookImageUrl(book.coverImage)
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
        buyItems: buyItems.map((item) => ({
            ...item,
            bundleId: item.bundleId || null,
        })),
        sellItems,
        buySubtotal: Number(o.buySubtotal || 0),
        tradeInCredit,
        exchangeCredit,
        sellCredit: Number(o.sellCredit || tradeInCredit + exchangeCredit),
        exchangeStatus: o.exchangeStatus || (exchangeCredit > 0 ? 'pending_review' : 'not_required'),
        exchangeReviewNote: o.exchangeReviewNote || '',
        exchangeReviewedAt: o.exchangeReviewedAt || null,
        exchangePaidAmount: Number(o.exchangePaidAmount || 0),
        exchangePaidAt: o.exchangePaidAt || null,
        exchangePaymentReference: o.exchangePaymentReference || '',
        paymentMethod: o.paymentMethod || 'none',
        paymentStatus: o.paymentStatus || 'unpaid',
        paymentAmount: Number(o.paymentAmount || 0),
        razorpayOrderId: o.razorpayOrderId || '',
        razorpayPaymentId: o.razorpayPaymentId || '',
        paymentCapturedAt: o.paymentCapturedAt || null,
        payableAmount: Number(o.payableAmount || 0),
        shippingCharge: Number(o.shippingCharge || 0),
        status: o.status,
        notes: o.notes,
        addressId: o.addressId || null,
        shippingAddress: o.shippingAddress || null,
        studentId: o.studentId?._id || o.studentId || null,
        studentName: o.studentId?.fullName || o.studentId?.name || '',
        studentEmail: o.studentId?.email || '',
        studentPhone: o.studentId?.phone || '',
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
    };
};

exports.getMyOrders = async (req, res) => {
    try {
        const studentId = req.user.id;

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

        return res.status(status.OK).json({ success: true, data });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        const id = req.params.id;
        const studentId = req.user.id;

        const order = await TradeOrder.findOne({ _id: id, studentId, deletedAt: null }).populate(
            'addressId',
            'label fullName phone addressLine1 addressLine2 city state country pincode isDefault',
        );

        if (!order) {
            return res.status(status.NotFound).json({ success: false, message: 'Order not found' });
        }

        const formatted = await formatTradeOrderResponse(order);

        return res.status(status.OK).json({
            success: true,
            data: {
                _id: formatted._id,
                tradeOrderId: formatted.tradeOrderId,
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
                shippingAddress: formatted.shippingAddress || null,
                buyItems: formatted.buyItems,
                sellItems: formatted.sellItems,
                buySubtotal: formatted.buySubtotal,
                sellCredit: formatted.sellCredit,
                tradeInCredit: formatted.tradeInCredit,
                exchangeCredit: formatted.exchangeCredit,
                exchangeStatus: formatted.exchangeStatus,
                exchangeReviewNote: formatted.exchangeReviewNote,
                exchangeReviewedAt: formatted.exchangeReviewedAt,
                exchangePaidAmount: formatted.exchangePaidAmount,
                exchangePaidAt: formatted.exchangePaidAt,
                exchangePaymentReference: formatted.exchangePaymentReference,
                paymentMethod: formatted.paymentMethod,
                paymentStatus: formatted.paymentStatus,
                paymentAmount: formatted.paymentAmount,
                razorpayOrderId: formatted.razorpayOrderId,
                razorpayPaymentId: formatted.razorpayPaymentId,
                paymentCapturedAt: formatted.paymentCapturedAt,
                payableAmount: formatted.payableAmount,
                shippingCharge: formatted.shippingCharge,
                status: formatted.status,
                notes: formatted.notes,
                createdAt: formatted.createdAt,
                updatedAt: formatted.updatedAt,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

const formatShippingTrackingData = (order) => ({
    tradeOrderId: order.tradeOrderId,
    shippingStatus: order.shippingStatus,
    trackingNumber: order.trackingNumber,
    shippingCarrier: order.shippingCarrier,
    shippedAt: order.shippedAt,
    estimatedDeliveryDate: order.estimatedDeliveryDate,
    actualDeliveryDate: order.actualDeliveryDate,
    shippingAddress: order.shippingAddress || null,
    timeline: (order.shippingTimeline || []).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)),
});

const getOrCreateCart = async (studentId) => {
    let cart = await Cart.findOne({ studentId });

    if (!cart) {
        cart = await Cart.create({ studentId, items: [] });
    }

    return cart;
};

exports.reorderOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const studentId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid order id',
            });
        }

        const order = await TradeOrder.findOne({ _id: id, studentId, deletedAt: null });

        if (!order) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Order not found',
            });
        }

        const buyItems = Array.isArray(order.buyItems) ? order.buyItems : [];

        if (!buyItems.length) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'This order has no buy items to reorder',
            });
        }

        const cart = await getOrCreateCart(studentId);
        const addedItems = [];

        for (const item of buyItems) {
            const bookId = item.bookId && item.bookId._id ? item.bookId._id : item.bookId;
            const quantity = Number(item.quantity || 0);

            if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid book found in order',
                });
            }

            if (!Number.isInteger(quantity) || quantity <= 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid quantity found in order',
                });
            }

            const book = await Book.findOne({
                _id: bookId,
                deletedAt: null,
                status: 'Active',
            });

            if (!book) {
                return res.status(status.NotFound).json({
                    success: false,
                    message: `Book not found: ${item.title || 'Unknown book'}`,
                });
            }

            if (book.stock < quantity) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Only ${book.stock} units available for ${book.title}`,
                });
            }

            const existingItem = cart.items.find(
                (cartItem) =>
                    String(cartItem.bookId) === String(book._id) &&
                    (cartItem.itemType || 'buy') === 'buy' &&
                    (cartItem.bookSource || 'book') === 'book',
            );

            if (existingItem) {
                const nextQuantity = Number(existingItem.quantity || 0) + quantity;

                if (nextQuantity > book.stock) {
                    return res.status(status.BadRequest).json({
                        success: false,
                        message: `Only ${book.stock} units available for ${book.title}`,
                    });
                }

                existingItem.quantity = nextQuantity;
                existingItem.priceSnapshot = Number(book.sellingPrice || 0);
            } else {
                cart.items.push({
                    itemType: 'buy',
                    bookId: book._id,
                    bookSource: 'book',
                    quantity,
                    priceSnapshot: Number(book.sellingPrice || 0),
                    buybackPercentageSnapshot: Number(book.buybackPercentage || 0),
                });
            }

            addedItems.push({
                bookId: book._id,
                title: book.title,
                quantity,
            });
        }

        await cart.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Order books added to cart successfully',
            data: {
                orderId: order.tradeOrderId,
                cartId: cart._id,
                addedItems,
                skippedExchangeItems: Array.isArray(order.sellItems)
                    ? order.sellItems.filter((item) => (item.bookSource || 'book') === 'student-book').length
                    : 0,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Initiate shipping for an order (Admin)
exports.initiateShipping = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { shippingCarrier, trackingNumber, estimatedDeliveryDate, notes } = req.body;

        const order = await TradeOrder.findById(orderId);
        if (!order) {
            return res.status(status.NotFound).json({ success: false, message: 'Order not found' });
        }

        if (order.shippingStatus !== 'pending') {
            return res.status(status.BadRequest).json({ 
                success: false, 
                message: `Cannot initiate shipping for order with status: ${order.shippingStatus}` 
            });
        }

        order.shippingStatus = 'processing';
        order.shippingCarrier = shippingCarrier || '';
        order.trackingNumber = trackingNumber || '';
        order.estimatedDeliveryDate = estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null;
        
        // Add to timeline
        order.shippingTimeline.push({
            status: 'processing',
            description: notes || 'Shipment processing started',
            timestamp: new Date(),
        });

        await order.save();

        // 🔔 Notify the student about shipment update
        try {
            const Notification = require('../models/notification.model');
            const { sendNotification } = require('../utils/socket');

            const notifTitle = `Shipment Update: PROCESSING`;
            const notifMessage = `Your order ${order.tradeOrderId} shipping process has been initiated! Carrier: ${shippingCarrier || 'N/A'}, Tracking: ${trackingNumber || 'N/A'}.`;

            const notif = new Notification({
                type: 'order_status_change',
                target: 'student',
                studentId: order.studentId,
                title: notifTitle,
                message: notifMessage,
            });
            await notif.save();
            console.log('✅ Shipment initiation student notification sent:', notif._id);
        } catch (notifErr) {
            console.error('❌ Failed to create shipment initiation notification:', notifErr);
        }

        const formatted = await formatTradeOrderResponse(order);
        return res.status(status.OK).json({ 
            success: true, 
            message: 'Shipping initiated successfully',
            data: formatted 
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

// Update shipping status (Admin)
exports.updateShippingStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { shippingStatus, location, description } = req.body;

        const validStatuses = ['pending', 'processing', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'];
        if (!validStatuses.includes(shippingStatus)) {
            return res.status(status.BadRequest).json({ 
                success: false, 
                message: `Invalid shipping status. Allowed values: ${validStatuses.join(', ')}` 
            });
        }

        const order = await TradeOrder.findById(orderId);
        if (!order) {
            return res.status(status.NotFound).json({ success: false, message: 'Order not found' });
        }

        order.shippingStatus = shippingStatus;

        // Set actual delivery date if delivered
        if (shippingStatus === 'delivered') {
            order.actualDeliveryDate = new Date();
        }

        // Set shipped date if shipped
        if (shippingStatus === 'shipped' && !order.shippedAt) {
            order.shippedAt = new Date();
        }

        // Add to timeline
        order.shippingTimeline.push({
            status: shippingStatus,
            description: description || `Status updated to ${shippingStatus}`,
            location: location || '',
            timestamp: new Date(),
        });

        await order.save();

        // 🔔 Notify the student about shipment update
        try {
            const Notification = require('../models/notification.model');
            const { sendNotification } = require('../utils/socket');

            const statusText = shippingStatus.toUpperCase().replace(/_/g, ' ');
            const notifTitle = `Shipment Update: ${statusText}`;
            let notifMessage = `Your order ${order.tradeOrderId} shipment status is now "${shippingStatus}".`;
            if (description) {
                notifMessage += ` Details: ${description}`;
            }
            if (location) {
                notifMessage += ` (Location: ${location})`;
            }

            const notif = new Notification({
                type: 'order_status_change',
                target: 'student',
                studentId: order.studentId,
                title: notifTitle,
                message: notifMessage,
            });
            await notif.save();
            console.log('✅ Shipment status update student notification sent:', notif._id);
        } catch (notifErr) {
            console.error('❌ Failed to create shipment update notification:', notifErr);
        }

        const formatted = await formatTradeOrderResponse(order);
        return res.status(status.OK).json({ 
            success: true, 
            message: 'Shipping status updated successfully',
            data: formatted 
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

// Get shipment tracking details (Student/User)
exports.getShippingTracking = async (req, res) => {
    try {
        const { orderId } = req.params;
        const studentId = req.user.id;

        const order = await TradeOrder.findOne({ _id: orderId, studentId, deletedAt: null });
        if (!order) {
            return res.status(status.NotFound).json({ success: false, message: 'Order not found' });
        }

        return res.status(status.OK).json({ 
            success: true, 
            data: formatShippingTrackingData(order) 
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

// Get shipment tracking details (Admin)
exports.getShippingTrackingAdmin = async (req, res) => {
    try {
        const { orderId } = req.params;

        const order = await TradeOrder.findOne({ _id: orderId, deletedAt: null })
            .populate('studentId', 'fullName name email phone')
            .populate('addressId', 'label fullName phone addressLine1 addressLine2 city state country pincode isDefault');

        if (!order) {
            return res.status(status.NotFound).json({ success: false, message: 'Order not found' });
        }

        const formattedOrder = await formatTradeOrderResponse(order);

        return res.status(status.OK).json({
            success: true,
            data: {
                ...formattedOrder,
                shippingDetails: formatShippingTrackingData(order),
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

// Get all orders with shipping status (Admin)
exports.getAllOrdersWithShipping = async (req, res) => {
    try {
        const { page = 1, limit = 10, shippingStatus, search } = req.query;
        const skip = (Number(page) - 1) * Number(limit);

        let query = { deletedAt: null };

        if (shippingStatus) {
            query.shippingStatus = shippingStatus;
        }

        if (search) {
            query.$or = [
                { tradeOrderId: { $regex: search, $options: 'i' } },
                { 'shippingAddress.fullName': { $regex: search, $options: 'i' } },
                { trackingNumber: { $regex: search, $options: 'i' } },
            ];
        }

        const total = await TradeOrder.countDocuments(query);
        const orders = await TradeOrder.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(Number(limit))
            .populate('studentId', 'fullName email phone');

        const data = await Promise.all(
            orders.map(async (order) => {
                const formatted = await formatTradeOrderResponse(order);
                return {
                    ...formatted,
                    shippingStatus: order.shippingStatus,
                    trackingNumber: order.trackingNumber,
                    shippingCarrier: order.shippingCarrier,
                    estimatedDeliveryDate: order.estimatedDeliveryDate,
                    actualDeliveryDate: order.actualDeliveryDate,
                };
            }),
        );

        return res.status(status.OK).json({ 
            success: true, 
            data,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                totalPages: Math.ceil(total / Number(limit)),
            }
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};
