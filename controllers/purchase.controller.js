const mongoose = require('mongoose');

const Purchase = require('../models/purchase.model');
const PurchasePayment = require('../models/purchasePayment.model');
const Book = require('../models/book.model');
const Publisher = require('../models/publisher.model');
const Student = require('../models/student.model');
const status = require('../utils/statusCodes');
const { createPurchaseValidation, updatePurchaseValidation } = require('../validations/purchase.validation');

const generatePurchaseOrderId = async () => {
    const count = await Purchase.countDocuments();
    const nextNumber = count + 1;

    return `ORD-${new Date().getFullYear()}-${String(nextNumber).padStart(4, '0')}`;
};

exports.createPurchase = async (req, res) => {
    try {
        const validationMessage = createPurchaseValidation(req.body);

        if (validationMessage) {
            return res.status(status.BadRequest).json({
                success: false,
                message: validationMessage,
            });
        }

        const customerId = req.user.id;
        const { bookId, quantity, pricePerBook, notes } = req.body;

        const student = await Student.findOne({
            _id: customerId,
            deletedAt: null,
        });

        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
            });
        }

        const book = await Book.findOne({
            _id: bookId,
            deletedAt: null,
        });

        if (!book) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Book not found',
            });
        }

        const publisher = await Publisher.findOne({
            _id: book.publisherId,
            deletedAt: null,
        });

        if (!publisher) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Publisher not found',
            });
        }

        const finalQuantity = Number(quantity);
        const finalPricePerBook = Number(pricePerBook);
        const totalAmount = finalQuantity * finalPricePerBook;
        const purchaseOrderId = await generatePurchaseOrderId();

        const data = await Purchase.create({
            purchaseOrderId,
            customerId: student._id,
            customerName: student.name,
            bookId: book._id,
            bookTitle: book.title,
            authorName: book.author || '',
            isbnNo: book.isbn || '',
            category: book.category || '',
            edition: book.edition || '',
            language: book.language || '',
            stock: book.stock || 0,
            publisherId: publisher._id,
            publisherName: publisher.name,
            quantity: finalQuantity,
            pricePerBook: finalPricePerBook,
            totalAmount,
            paymentStatus: 'Unpaid',
            status: 'Pending Shipment',
            orderDate: new Date(),
            notes: notes || '',
        });

        await PurchasePayment.create({
            purchaseId: data._id,
            amountPaid: 0,
            paymentMethod: 'UPI',
            transactionId: '',
            paymentDate: null,
            paymentStatus: 'Pending',
        });

        return res.status(status.CREATED).json({
            success: true,
            message: 'Purchase created successfully',
            data,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updatePurchase = async (req, res) => {
    try {
        const validationMessage = updatePurchaseValidation(req.body);

        if (validationMessage) {
            return res.status(status.BadRequest).json({
                success: false,
                message: validationMessage,
            });
        }

        const purchaseId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(purchaseId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid purchase id',
            });
        }

        const purchase = await Purchase.findOne({
            _id: purchaseId,
            deletedAt: null,
        });

        if (!purchase) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Purchase not found',
            });
        }

        let updatedBook = null;
        let updatedPublisher = null;

        if (req.body.bookId) {
            updatedBook = await Book.findOne({
                _id: req.body.bookId,
                deletedAt: null,
            });

            if (!updatedBook) {
                return res.status(status.NotFound).json({
                    success: false,
                    message: 'Book not found',
                });
            }

            updatedPublisher = await Publisher.findOne({
                _id: updatedBook.publisherId,
                deletedAt: null,
            });

            if (!updatedPublisher) {
                return res.status(status.NotFound).json({
                    success: false,
                    message: 'Publisher not found',
                });
            }

            purchase.bookId = updatedBook._id;
            purchase.bookTitle = updatedBook.title;
            purchase.authorName = updatedBook.author || '';
            purchase.isbnNo = updatedBook.isbn || '';
            purchase.category = updatedBook.category || '';
            purchase.edition = updatedBook.edition || '';
            purchase.language = updatedBook.language || '';
            purchase.stock = updatedBook.stock || 0;
            purchase.publisherId = updatedPublisher._id;
            purchase.publisherName = updatedPublisher.name;
        }

        if (req.body.quantity !== undefined) {
            purchase.quantity = Number(req.body.quantity);
        }

        if (req.body.pricePerBook !== undefined) {
            purchase.pricePerBook = Number(req.body.pricePerBook);
        }

        purchase.totalAmount = Number(purchase.quantity) * Number(purchase.pricePerBook);

        if (req.body.status) {
            purchase.status = req.body.status;
        }

        if (req.body.paymentStatus) {
            purchase.paymentStatus = req.body.paymentStatus;
        }

        if (req.body.notes !== undefined) {
            purchase.notes = req.body.notes;
        }

        await purchase.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Purchase updated successfully',
            data: purchase,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getPurchases = async (req, res) => {
    try {
        const { search, paymentStatus, status: orderStatus, page, limit } = req.query;

        const filter = { deletedAt: null };

        if (search) {
            filter.$or = [
                { bookTitle: { $regex: search, $options: 'i' } },
                { publisherName: { $regex: search, $options: 'i' } },
                { customerName: { $regex: search, $options: 'i' } },
                { purchaseOrderId: { $regex: search, $options: 'i' } },
            ];
        }

        if (paymentStatus) {
            filter.paymentStatus = paymentStatus;
        }

        if (orderStatus) {
            filter.status = orderStatus;
        }

        let data;
        let totalOrders;

        if (page && limit) {
            const pageNumber = Number(page);
            const limitNumber = Number(limit);
            const skip = (pageNumber - 1) * limitNumber;

            totalOrders = await Purchase.countDocuments(filter);

            data = await Purchase.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNumber)
                .select('bookTitle publisherName customerName orderDate totalAmount purchaseOrderId paymentStatus status');
        } else {
            data = await Purchase.find(filter)
                .sort({ createdAt: -1 })
                .select('bookTitle publisherName customerName orderDate totalAmount purchaseOrderId paymentStatus status');

            totalOrders = data.length;
        }

        const revenueResult = await Purchase.aggregate([
            {
                $match: {
                    deletedAt: null,
                    status: { $ne: 'Cancelled' },
                },
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$totalAmount' },
                },
            },
        ]);

        const pendingCount = await Purchase.countDocuments({
            deletedAt: null,
            status: 'Pending Shipment',
        });

        const cancelledCount = await Purchase.countDocuments({
            deletedAt: null,
            status: 'Cancelled',
        });

        return res.status(status.OK).json({
            success: true,
            metaData: {
                totalRevenue: revenueResult.length ? revenueResult[0].totalRevenue : 0,
                totalOrders: await Purchase.countDocuments({ deletedAt: null }),
                pending: pendingCount,
                cancelled: cancelledCount,
            },
            total: totalOrders,
            data,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getPurchaseById = async (req, res) => {
    try {
        const purchaseId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(purchaseId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid purchase id',
            });
        }

        const purchase = await Purchase.findOne({
            _id: purchaseId,
            deletedAt: null,
        });

        if (!purchase) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Purchase not found',
            });
        }

        const publisher = await Publisher.findOne({
            _id: purchase.publisherId,
            deletedAt: null,
        });

        const student = await Student.findOne({
            _id: purchase.customerId,
            deletedAt: null,
        });

        const payment = await PurchasePayment.findOne({
            purchaseId: purchase._id,
            deletedAt: null,
        }).sort({ createdAt: -1 });

        return res.status(status.OK).json({
            success: true,
            data: {
                purchaseId: purchase._id,
                purchaseOrderId: purchase.purchaseOrderId,
                orderDate: purchase.orderDate,
                paymentStatus: purchase.paymentStatus,
                status: purchase.status,
                notes: purchase.notes,

                bookSection: {
                    bookId: purchase.bookId,
                    bookTitle: purchase.bookTitle,
                    authorName: purchase.authorName,
                    isbnNo: purchase.isbnNo,
                    category: purchase.category,
                    edition: purchase.edition,
                    language: purchase.language,
                    stock: purchase.stock,
                },

                publisherSection: {
                    publisherId: purchase.publisherId,
                    companyName: publisher ? publisher.name : purchase.publisherName,
                    website: publisher ? publisher.website || '' : '',
                    email: publisher ? publisher.email || '' : '',
                    phone: publisher ? publisher.phone || '' : '',
                },

                customerSection: {
                    customerId: purchase.customerId,
                    studentName: student ? student.name : purchase.customerName,
                    email: student ? student.email || '' : '',
                    phone: student ? student.phone || student.mobile || '' : '',
                    address: student ? student.address || '' : '',
                },

                orderSummary: {
                    quantity: purchase.quantity,
                    pricePerBook: purchase.pricePerBook,
                    totalAmount: purchase.totalAmount,
                },

                paymentSection: {
                    method: payment ? payment.paymentMethod : '',
                    transactionId: payment ? payment.transactionId : '',
                    paymentDate: payment ? payment.paymentDate : null,
                    status: payment ? payment.paymentStatus : 'Pending',
                    amountPaid: payment ? payment.amountPaid : 0,
                },
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.deletePurchase = async (req, res) => {
    try {
        const purchaseId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(purchaseId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid purchase id',
            });
        }

        const data = await Purchase.findOneAndUpdate({ _id: purchaseId, deletedAt: null }, { deletedAt: new Date() }, { new: true });

        if (!data) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Purchase not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            message: 'Purchase deleted successfully',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
