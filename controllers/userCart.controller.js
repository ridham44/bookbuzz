const mongoose = require('mongoose');
const Cart = require('../models/cart.model');
const Book = require('../models/book.model');
const Student = require('../models/student.model');
const TradeOrder = require('../models/tradeOrder.model');
const status = require('../utils/statusCodes');

const CART_BOOK_POPULATE_FIELDS =
    'title author publisherId publisherName isbn bookType language edition originalPrice sellingPrice buybackPercentage tradeInEnabled stock coverImage status academicDistribution createdAt updatedAt';

const toNumber = (value, fallback = 1) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const getBuybackUnitValue = (book) => {
    const baseValue = Number(book.originalPrice ?? book.sellingPrice ?? 0);
    const buybackPercentage = Number(book.buybackPercentage ?? 0);

    return Math.max(0, Math.round(baseValue * (buybackPercentage / 100)));
};

const buildBookDetails = (book = {}, fallbackBookId = null) => ({
    _id: book._id || fallbackBookId || null,
    title: book.title || null,
    author: book.author || null,
    publisherId: book.publisherId || null,
    publisherName: book.publisherName || null,
    isbn: book.isbn || null,
    bookType: book.bookType || null,
    language: book.language || null,
    edition: book.edition || null,
    originalPrice: Number(book.originalPrice || 0),
    sellingPrice: Number(book.sellingPrice || 0),
    buybackPercentage: Number(book.buybackPercentage || 0),
    tradeInEnabled: Boolean(book.tradeInEnabled),
    stock: Number(book.stock || 0),
    coverImage: book.coverImage || null,
    status: book.status || null,
    academicDistribution: Array.isArray(book.academicDistribution) ? book.academicDistribution : [],
    createdAt: book.createdAt || null,
    updatedAt: book.updatedAt || null,
});

const formatCartResponse = (cartDoc) => {
    const data = cartDoc.toObject ? cartDoc.toObject() : cartDoc;

    const items = (data.items || []).map((item) => {
        const book = item.bookId || {};
        const bookDetails = buildBookDetails(book, item.bookId);
        const quantity = Number(item.quantity || 0);
        const itemType = item.itemType || 'buy';
        const unitPrice =
            itemType === 'sell'
                ? getBuybackUnitValue(book)
                : Number(item.priceSnapshot || book.sellingPrice || 0);

        return {
            itemType,
            bookId: book._id || item.bookId,
            book: bookDetails,
            title: book.title || null,
            author: book.author || null,
            coverImage: book.coverImage || null,
            bookType: book.bookType || null,
            language: book.language || null,
            edition: book.edition || null,
            quantity,
            unitPrice,
            lineTotal: unitPrice * quantity,
            stock: Number(book.stock || 0),
            buybackPercentage: Number(item.buybackPercentageSnapshot || book.buybackPercentage || 0),
        };
    });

    const buyItems = items.filter((item) => item.itemType === 'buy');
    const sellItems = items.filter((item) => item.itemType === 'sell');

    const buySubtotal = buyItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const sellCredit = sellItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const payableAmount = Math.max(buySubtotal - sellCredit, 0);

    return {
        studentId: data.studentId,
        totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
        totalBuyItems: buyItems.reduce((sum, item) => sum + item.quantity, 0),
        totalSellItems: sellItems.reduce((sum, item) => sum + item.quantity, 0),
        buySubtotal,
        sellCredit,
        payableAmount,
        items,
        buyItems,
        sellItems,
    };
};

const getStudentOrThrow = async (studentId) => {
    const student = await Student.findOne({
        _id: studentId,
        deletedAt: null,
    });

    if (!student) {
        return null;
    }

    return student;
};

const getCartForStudent = async (studentId) => {
    let cart = await Cart.findOne({ studentId });

    if (!cart) {
        cart = await Cart.create({ studentId, items: [] });
    }

    return cart;
};

const populateCart = async (cartId) => {
    return Cart.findById(cartId).populate('items.bookId', CART_BOOK_POPULATE_FIELDS);
};

const addItemToCart = async (req, res, itemType) => {
    try {
        const studentId = req.user.id;
        const { bookId, quantity } = req.body;

        if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Valid bookId is required',
            });
        }

        const qty = toNumber(quantity, 1);

        if (!Number.isInteger(qty) || qty < 1) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Quantity must be an integer greater than 0',
            });
        }

        const student = await getStudentOrThrow(studentId);

        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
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
                message: 'Book not found',
            });
        }

        if (itemType === 'buy') {
            if (book.stock <= 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Book is out of stock',
                });
            }

            if (qty > book.stock) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Only ${book.stock} units available in stock`,
                });
            }
        } else {
            if (!book.tradeInEnabled || Number(book.buybackPercentage || 0) <= 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'This book is not enabled for trade-in',
                });
            }
        }

        const cart = await getCartForStudent(studentId);
        const existingItemIndex = cart.items.findIndex(
            (item) => String(item.bookId) === String(bookId) && (item.itemType || 'buy') === itemType,
        );

        if (existingItemIndex > -1) {
            const nextQuantity = cart.items[existingItemIndex].quantity + qty;

            if (itemType === 'buy' && nextQuantity > book.stock) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Only ${book.stock} units available in stock`,
                });
            }

            cart.items[existingItemIndex].quantity = nextQuantity;
            cart.items[existingItemIndex].priceSnapshot = Number(book.sellingPrice || 0);
            cart.items[existingItemIndex].buybackPercentageSnapshot = Number(book.buybackPercentage || 0);
            cart.items[existingItemIndex].itemType = itemType;
        } else {
            cart.items.push({
                itemType,
                bookId,
                quantity: qty,
                priceSnapshot: Number(book.sellingPrice || 0),
                buybackPercentageSnapshot: Number(book.buybackPercentage || 0),
            });
        }

        await cart.save();

        const populatedCart = await populateCart(cart._id);

        return res.status(status.OK).json({
            success: true,
            message: itemType === 'buy' ? 'Book added to cart' : 'Book added for trade-in',
            data: formatCartResponse(populatedCart),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

const updateItemQuantity = async (req, res, itemType) => {
    try {
        const studentId = req.user.id;
        const { bookId } = req.params;
        const { quantity } = req.body;

        if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Valid bookId is required',
            });
        }

        const qty = toNumber(quantity, NaN);

        if (!Number.isInteger(qty) || qty < 1) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Quantity must be an integer greater than 0',
            });
        }

        const cart = await Cart.findOne({ studentId });

        if (!cart) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Cart not found',
            });
        }

        const itemIndex = cart.items.findIndex(
            (item) => String(item.bookId) === String(bookId) && (item.itemType || 'buy') === itemType,
        );

        if (itemIndex === -1) {
            return res.status(status.NotFound).json({
                success: false,
                message: itemType === 'buy' ? 'Book not found in cart' : 'Book not found in trade-in cart',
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
                message: 'Book not found',
            });
        }

        if (itemType === 'buy' && qty > book.stock) {
            return res.status(status.BadRequest).json({
                success: false,
                message: `Only ${book.stock} units available in stock`,
            });
        }

        if (itemType === 'sell' && (!book.tradeInEnabled || Number(book.buybackPercentage || 0) <= 0)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'This book is not enabled for trade-in',
            });
        }

        cart.items[itemIndex].quantity = qty;
        cart.items[itemIndex].priceSnapshot = Number(book.sellingPrice || 0);
        cart.items[itemIndex].buybackPercentageSnapshot = Number(book.buybackPercentage || 0);
        cart.items[itemIndex].itemType = itemType;

        await cart.save();

        const populatedCart = await populateCart(cart._id);

        return res.status(status.OK).json({
            success: true,
            message: itemType === 'buy' ? 'Cart quantity updated' : 'Trade-in quantity updated',
            data: formatCartResponse(populatedCart),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

const removeItemFromCart = async (req, res, itemType) => {
    try {
        const studentId = req.user.id;
        const { bookId } = req.params;

        if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Valid bookId is required',
            });
        }

        const cart = await Cart.findOne({ studentId });

        if (!cart) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Cart not found',
            });
        }

        const previousLength = cart.items.length;
        cart.items = cart.items.filter(
            (item) => !(String(item.bookId) === String(bookId) && (item.itemType || 'buy') === itemType),
        );

        if (previousLength === cart.items.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: itemType === 'buy' ? 'Book not found in cart' : 'Book not found in trade-in cart',
            });
        }

        await cart.save();

        const populatedCart = await populateCart(cart._id);

        return res.status(status.OK).json({
            success: true,
            message: itemType === 'buy' ? 'Book removed from cart' : 'Book removed from trade-in cart',
            data: formatCartResponse(populatedCart),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

const generateTradeOrderId = async () => {
    const count = await TradeOrder.countDocuments();
    const nextNumber = count + 1;
    return `TRD-${new Date().getFullYear()}-${String(nextNumber).padStart(4, '0')}`;
};

exports.addToCart = async (req, res) => addItemToCart(req, res, 'buy');
exports.addSellBookToCart = async (req, res) => addItemToCart(req, res, 'sell');
exports.getMyCart = async (req, res) => {
    try {
        const studentId = req.user.id;
        const cart = await Cart.findOne({ studentId }).populate('items.bookId', CART_BOOK_POPULATE_FIELDS);

        if (!cart) {
            return res.status(status.OK).json({
                success: true,
                data: {
                    studentId,
                    totalItems: 0,
                    totalBuyItems: 0,
                    totalSellItems: 0,
                    buySubtotal: 0,
                    sellCredit: 0,
                    payableAmount: 0,
                    items: [],
                    buyItems: [],
                    sellItems: [],
                },
            });
        }

        return res.status(status.OK).json({
            success: true,
            data: formatCartResponse(cart),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updateCartItemQuantity = async (req, res) => updateItemQuantity(req, res, 'buy');
exports.updateSellCartItemQuantity = async (req, res) => updateItemQuantity(req, res, 'sell');
exports.removeCartItem = async (req, res) => removeItemFromCart(req, res, 'buy');
exports.removeSellCartItem = async (req, res) => removeItemFromCart(req, res, 'sell');

exports.clearCart = async (req, res) => {
    try {
        const studentId = req.user.id;

        const cart = await Cart.findOne({ studentId });

        if (!cart) {
            return res.status(status.OK).json({
                success: true,
                message: 'Cart is already empty',
                data: {
                    studentId,
                    totalItems: 0,
                    totalBuyItems: 0,
                    totalSellItems: 0,
                    buySubtotal: 0,
                    sellCredit: 0,
                    payableAmount: 0,
                    items: [],
                    buyItems: [],
                    sellItems: [],
                },
            });
        }

        cart.items = [];
        await cart.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Cart cleared successfully',
            data: {
                studentId,
                totalItems: 0,
                totalBuyItems: 0,
                totalSellItems: 0,
                buySubtotal: 0,
                sellCredit: 0,
                payableAmount: 0,
                items: [],
                buyItems: [],
                sellItems: [],
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.checkoutCart = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { notes } = req.body || {};

        const cart = await Cart.findOne({ studentId }).populate('items.bookId', CART_BOOK_POPULATE_FIELDS);

        if (!cart || !cart.items.length) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Cart is empty',
            });
        }

        const cartData = formatCartResponse(cart);
        const buyItems = cartData.items.filter((item) => item.itemType === 'buy');
        const sellItems = cartData.items.filter((item) => item.itemType === 'sell');

        if (!buyItems.length) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Add at least one new book to buy before checkout',
            });
        }

        const bookUpdates = [];
        const buyOrderItems = [];
        const sellOrderItems = [];

        for (const item of buyItems) {
            const book = await Book.findOne({
                _id: item.bookId,
                deletedAt: null,
                status: 'Active',
            });

            if (!book) {
                return res.status(status.NotFound).json({
                    success: false,
                    message: `Book not found: ${item.title}`,
                });
            }

            if (book.stock < item.quantity) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Only ${book.stock} units available for ${book.title}`,
                });
            }

            bookUpdates.push({ book, delta: -item.quantity });
            buyOrderItems.push({
                bookId: book._id,
                title: book.title,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                lineTotal: item.lineTotal,
                itemType: 'buy',
            });
        }

        for (const item of sellItems) {
            const book = await Book.findOne({
                _id: item.bookId,
                deletedAt: null,
                status: 'Active',
            });

            if (!book) {
                return res.status(status.NotFound).json({
                    success: false,
                    message: `Trade-in book not found: ${item.title}`,
                });
            }

            if (!book.tradeInEnabled || Number(book.buybackPercentage || 0) <= 0) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Trade-in is disabled for ${book.title}`,
                });
            }

            bookUpdates.push({ book, delta: item.quantity });
            sellOrderItems.push({
                bookId: book._id,
                title: book.title,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                lineTotal: item.lineTotal,
                itemType: 'sell',
                buybackPercentage: item.buybackPercentage,
            });
        }

        const tradeOrderId = await generateTradeOrderId();

        const tradeOrder = await TradeOrder.create({
            tradeOrderId,
            studentId,
            buyItems: buyOrderItems,
            sellItems: sellOrderItems,
            buySubtotal: cartData.buySubtotal,
            sellCredit: cartData.sellCredit,
            payableAmount: cartData.payableAmount,
            status: 'Completed',
            notes: notes || '',
        });

        for (const update of bookUpdates) {
            update.book.stock = Number(update.book.stock || 0) + update.delta;
            if (update.book.stock < 0) {
                update.book.stock = 0;
            }
            await update.book.save();
        }

        cart.items = [];
        await cart.save();

        return res.status(status.CREATED).json({
            success: true,
            message: 'Checkout completed successfully',
            data: {
                tradeOrderId: tradeOrder.tradeOrderId,
                buySubtotal: tradeOrder.buySubtotal,
                sellCredit: tradeOrder.sellCredit,
                payableAmount: tradeOrder.payableAmount,
                buyItems: tradeOrder.buyItems,
                sellItems: tradeOrder.sellItems,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
