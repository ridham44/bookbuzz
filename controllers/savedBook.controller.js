const mongoose = require('mongoose');
const SavedBook = require('../models/savedBook.model');
const Book = require('../models/book.model');
const status = require('../utils/statusCodes');
const { getImagekitUrl } = require('../utils/imageUrl');

exports.addSavedBook = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { bookId } = req.body;

        if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(status.BadRequest).json({ success: false, message: 'Valid bookId is required' });
        }

        const book = await Book.findOne({ _id: bookId, deletedAt: null });
        if (!book) return res.status(status.NotFound).json({ success: false, message: 'Book not found' });

        const existing = await SavedBook.findOne({ studentId, bookId, deletedAt: null });
        if (existing) return res.status(status.Conflict).json({ success: false, message: 'Book already saved' });

        const saved = await SavedBook.create({ studentId, bookId });

        return res.status(status.CREATED).json({ success: true, message: 'Book saved', data: saved });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.getSavedBooks = async (req, res) => {
    try {
        const studentId = req.user.id;

        const saved = await SavedBook.find({ studentId, deletedAt: null }).populate('bookId', 'title author sellingPrice coverImage');

        const data = saved.map((s) => ({
            _id: s._id,
            bookId: s.bookId ? s.bookId._id : null,
            title: s.bookId ? s.bookId.title : null,
            author: s.bookId ? s.bookId.author : null,
            sellingPrice: s.bookId ? s.bookId.sellingPrice : null,
            coverImage: s.bookId ? getImagekitUrl(s.bookId.coverImage) : null,
            savedAt: s.createdAt,
        }));

        return res.status(status.OK).json({ success: true, data });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.removeSavedBook = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { bookId } = req.params;

        if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
            return res.status(status.BadRequest).json({ success: false, message: 'Valid bookId is required' });
        }

        const data = await SavedBook.findOneAndUpdate({ studentId, bookId, deletedAt: null }, { deletedAt: new Date() }, { returnDocument: 'after' });

        if (!data) return res.status(status.NotFound).json({ success: false, message: 'Saved book not found' });

        return res.status(status.OK).json({ success: true, message: 'Saved book removed' });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};
