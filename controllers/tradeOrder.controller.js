const TradeOrder = require('../models/tradeOrder.model');
const Book = require('../models/book.model');
const StudentBook = require('../models/studentBook.model');
const status = require('../utils/statusCodes');
const { getBookImageUrl, getImagekitUrl } = require('../utils/imageUrl');

const formatTradeOrderItem = async (item = {}) => {
    const bookSource = item.bookSource || 'book';
    const bookId = item.bookId && item.bookId._id ? item.bookId._id : item.bookId;
    let book = item.bookId && item.bookId.title ? item.bookId : null;

    if (!book && bookId) {
        if (bookSource === 'student-book') {
            book = await StudentBook.findOne({ _id: bookId, deletedAt: null }).select(
                'title author images estimatedEarningPrice quantity exchangeEnabled adminStatus saleStatus',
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
        buyItems,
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
