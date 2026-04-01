const mongoose = require('mongoose');
const Cart = require('../models/cart.model');
const Book = require('../models/book.model');
const Student = require('../models/student.model');
const status = require('../utils/statusCodes');

const toNumber = (value, fallback = 1) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const formatCartResponse = (cartDoc) => {
    const data = cartDoc.toObject ? cartDoc.toObject() : cartDoc;

    const items = (data.items || []).map((item) => {
        const book = item.bookId || {};
        const unitPrice = Number(item.priceSnapshot || book.sellingPrice || 0);
        const quantity = Number(item.quantity || 0);

        return {
            bookId: book._id || item.bookId,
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
        };
    });

    const subTotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

    return {
        studentId: data.studentId,
        totalItems,
        subTotal,
        items,
    };
};

exports.addToCart = async (req, res) => {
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

        const student = await Student.findOne({
            _id: studentId,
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
            status: 'Active',
        });

        if (!book) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Book not found',
            });
        }

        if (book.stock <= 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Book is out of stock',
            });
        }

        let cart = await Cart.findOne({ studentId });

        if (!cart) {
            cart = await Cart.create({
                studentId,
                items: [],
            });
        }

        const existingItemIndex = cart.items.findIndex((item) => String(item.bookId) === String(bookId));

        if (existingItemIndex > -1) {
            const nextQuantity = cart.items[existingItemIndex].quantity + qty;

            if (nextQuantity > book.stock) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Only ${book.stock} units available in stock`,
                });
            }

            cart.items[existingItemIndex].quantity = nextQuantity;
            cart.items[existingItemIndex].priceSnapshot = Number(book.sellingPrice || 0);
        } else {
            if (qty > book.stock) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: `Only ${book.stock} units available in stock`,
                });
            }

            cart.items.push({
                bookId,
                quantity: qty,
                priceSnapshot: Number(book.sellingPrice || 0),
            });
        }

        await cart.save();

        const populatedCart = await Cart.findById(cart._id).populate('items.bookId', 'title author coverImage bookType language edition sellingPrice stock');

        return res.status(status.OK).json({
            success: true,
            message: 'Book added to cart',
            data: formatCartResponse(populatedCart),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getMyCart = async (req, res) => {
    try {
        const studentId = req.user.id;

        const cart = await Cart.findOne({ studentId }).populate('items.bookId', 'title author coverImage bookType language edition sellingPrice stock');

        if (!cart) {
            return res.status(status.OK).json({
                success: true,
                data: {
                    studentId,
                    totalItems: 0,
                    subTotal: 0,
                    items: [],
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

exports.updateCartItemQuantity = async (req, res) => {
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

        const itemIndex = cart.items.findIndex((item) => String(item.bookId) === String(bookId));

        if (itemIndex === -1) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Book not found in cart',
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

        if (qty > book.stock) {
            return res.status(status.BadRequest).json({
                success: false,
                message: `Only ${book.stock} units available in stock`,
            });
        }

        cart.items[itemIndex].quantity = qty;
        cart.items[itemIndex].priceSnapshot = Number(book.sellingPrice || 0);

        await cart.save();

        const populatedCart = await Cart.findById(cart._id).populate('items.bookId', 'title author coverImage bookType language edition sellingPrice stock');

        return res.status(status.OK).json({
            success: true,
            message: 'Cart quantity updated',
            data: formatCartResponse(populatedCart),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.removeCartItem = async (req, res) => {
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
        cart.items = cart.items.filter((item) => String(item.bookId) !== String(bookId));

        if (previousLength === cart.items.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Book not found in cart',
            });
        }

        await cart.save();

        const populatedCart = await Cart.findById(cart._id).populate('items.bookId', 'title author coverImage bookType language edition sellingPrice stock');

        return res.status(status.OK).json({
            success: true,
            message: 'Book removed from cart',
            data: formatCartResponse(populatedCart),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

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
                    subTotal: 0,
                    items: [],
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
                subTotal: 0,
                items: [],
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
