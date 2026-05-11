const TradeOrder = require('../models/tradeOrder.model');
const status = require('../utils/statusCodes');
const { getImagekitUrl } = require('../utils/imageUrl');

exports.getMyOrders = async (req, res) => {
    try {
        const studentId = req.user.id;

        const orders = await TradeOrder.find({ studentId, deletedAt: null })
            .sort({ createdAt: -1 })
            .populate('addressId', 'label fullName phone addressLine1 addressLine2 city state country pincode isDefault')
            .populate('buyItems.bookId', 'coverImage title author')
            .populate('sellItems.bookId', 'coverImage title author');

        const data = orders.map((order) => {
            const o = order.toObject();

            const mapItems = (items) =>
                items.map((it) => ({
                    ...it,
                    book: it.bookId
                        ? {
                              _id: it.bookId._id,
                              title: it.bookId.title,
                              author: it.bookId.author,
                              coverImage: getImagekitUrl(it.bookId.coverImage),
                          }
                        : null,
                }));

            return {
                _id: o._id,
                tradeOrderId: o.tradeOrderId,
                addressId: o.addressId
                    ? {
                          _id: o.addressId._id,
                          label: o.addressId.label,
                          fullName: o.addressId.fullName,
                          phone: o.addressId.phone,
                          addressLine1: o.addressId.addressLine1,
                          addressLine2: o.addressId.addressLine2,
                          city: o.addressId.city,
                          state: o.addressId.state,
                          country: o.addressId.country,
                          pincode: o.addressId.pincode,
                          isDefault: o.addressId.isDefault,
                      }
                    : null,
                shippingAddress: o.shippingAddress || null,
                buyItems: mapItems(o.buyItems || []),
                sellItems: mapItems(o.sellItems || []),
                buySubtotal: o.buySubtotal,
                sellCredit: o.sellCredit,
                payableAmount: o.payableAmount,
                shippingCharge: o.shippingCharge,
                status: o.status,
                notes: o.notes,
                createdAt: o.createdAt,
            };
        });

        return res.status(status.OK).json({ success: true, data });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        const id = req.params.id;
        const studentId = req.user.id;

        const order = await TradeOrder.findOne({ _id: id, studentId, deletedAt: null })
            .populate('addressId', 'label fullName phone addressLine1 addressLine2 city state country pincode isDefault')
            .populate('buyItems.bookId', 'coverImage title author')
            .populate('sellItems.bookId', 'coverImage title author');

        if (!order) {
            return res.status(status.NotFound).json({ success: false, message: 'Order not found' });
        }

        const o = order.toObject();
        const mapItems = (items) =>
            items.map((it) => ({
                ...it,
                book: it.bookId
                    ? {
                          _id: it.bookId._id,
                          title: it.bookId.title,
                          author: it.bookId.author,
                          coverImage: getImagekitUrl(it.bookId.coverImage),
                      }
                    : null,
            }));

        return res.status(status.OK).json({
            success: true,
            data: {
                _id: o._id,
                tradeOrderId: o.tradeOrderId,
                addressId: o.addressId
                    ? {
                          _id: o.addressId._id,
                          label: o.addressId.label,
                          fullName: o.addressId.fullName,
                          phone: o.addressId.phone,
                          addressLine1: o.addressId.addressLine1,
                          addressLine2: o.addressId.addressLine2,
                          city: o.addressId.city,
                          state: o.addressId.state,
                          country: o.addressId.country,
                          pincode: o.addressId.pincode,
                          isDefault: o.addressId.isDefault,
                      }
                    : null,
                shippingAddress: o.shippingAddress || null,
                buyItems: mapItems(o.buyItems || []),
                sellItems: mapItems(o.sellItems || []),
                buySubtotal: o.buySubtotal,
                sellCredit: o.sellCredit,
                payableAmount: o.payableAmount,
                shippingCharge: o.shippingCharge,
                status: o.status,
                notes: o.notes,
                createdAt: o.createdAt,
                updatedAt: o.updatedAt,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};
