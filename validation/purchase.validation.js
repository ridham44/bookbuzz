const mongoose = require('mongoose');

exports.createPurchaseValidation = (body) => {
    const { bookId, quantity, pricePerBook } = body;

    if (!bookId) {
        return 'Book id is required';
    }

    if (!mongoose.Types.ObjectId.isValid(bookId)) {
        return 'Invalid book id';
    }

    if (!quantity || Number(quantity) <= 0) {
        return 'Quantity must be greater than 0';
    }

    if (pricePerBook === undefined || Number(pricePerBook) < 0) {
        return 'Price per book is required';
    }

    return null;
};

exports.updatePurchaseValidation = (body) => {
    const { bookId, quantity, pricePerBook, status, paymentStatus } = body;

    if (bookId && !mongoose.Types.ObjectId.isValid(bookId)) {
        return 'Invalid book id';
    }

    if (quantity !== undefined && Number(quantity) <= 0) {
        return 'Quantity must be greater than 0';
    }

    if (pricePerBook !== undefined && Number(pricePerBook) < 0) {
        return 'Price per book must be valid';
    }

    if (status) {
        const validStatus = ['Pending Shipment', 'Delivered', 'Cancelled'];

        if (!validStatus.includes(status)) {
            return 'Invalid status';
        }
    }

    if (paymentStatus) {
        const validPaymentStatus = ['Unpaid', 'Partial', 'Paid'];

        if (!validPaymentStatus.includes(paymentStatus)) {
            return 'Invalid payment status';
        }
    }

    return null;
};