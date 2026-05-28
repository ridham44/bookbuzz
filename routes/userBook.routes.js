const express = require('express');
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');
const controller = require('../controllers/userBook.controller');
const cartController = require('../controllers/userCart.controller');
const savedBookController = require('../controllers/savedBook.controller');
const tradeOrderController = require('../controllers/tradeOrder.controller');
const addressController = require('../controllers/address.controller');
const razorpayController = require('../controllers/razorpay.controller');

const router = express.Router();

router.get('/books', controller.getPublicBooks);
router.get('/books/bundles/:id', controller.getPublicBundleById);
router.get('/books/academic', auth, controller.getBooksForLoggedInStudent);

router.post('/cart', auth, authorize('student'), cartController.addToCart);
router.post('/cart/sell', auth, authorize('student'), cartController.addSellBookToCart);
router.get('/cart', auth, authorize('student'), cartController.getMyCart);
router.put('/cart/:bookId', auth, authorize('student'), cartController.updateCartItemQuantity);
router.put('/cart/sell/:bookId', auth, authorize('student'), cartController.updateSellCartItemQuantity);
router.delete('/cart/:bookId', auth, authorize('student'), cartController.removeCartItem);
router.delete('/cart/sell/:bookId', auth, authorize('student'), cartController.removeSellCartItem);
router.post('/cart/checkout', auth, authorize('student'), cartController.checkoutCart);
router.delete('/cart', auth, authorize('student'), cartController.clearCart);

// Trade orders (order history)
router.get('/trade-orders/my', auth, authorize('student', 'user'), tradeOrderController.getMyOrders);
router.get('/trade-orders/:id', auth, authorize('student', 'user'), tradeOrderController.getOrderById);
router.post('/trade-orders/:id/reorder', auth, authorize('student', 'user'), tradeOrderController.reorderOrder);
router.post('/trade-orders/:tradeOrderId/payment/razorpay/order', auth, authorize('student', 'user'), razorpayController.createRazorpayOrder);
router.post('/trade-orders/:tradeOrderId/payment/razorpay/verify', auth, authorize('student', 'user'), razorpayController.verifyRazorpayPayment);

// Shipping & Tracking (Student)
router.get('/trade-orders/:orderId/shipping/track', auth, authorize('student', 'user','admin'), tradeOrderController.getShippingTracking);

// Saved books (wishlist)
router.post('/saved-books', auth, authorize('student', 'user'), savedBookController.addSavedBook);
router.get('/saved-books', auth, authorize('student', 'user'), savedBookController.getSavedBooks);
router.delete('/saved-books/:bookId', auth, authorize('student', 'user'), savedBookController.removeSavedBook);

// Addresses (manage saved addresses for checkout)
router.post('/addresses', auth, authorize('student', 'user'), addressController.createAddress);
router.get('/addresses', auth, authorize('student', 'user'), addressController.getMyAddresses);
router.get('/addresses/:id', auth, authorize('student', 'user'), addressController.getAddressById);
router.put('/addresses/:id', auth, authorize('student', 'user'), addressController.updateAddress);
router.delete('/addresses/:id', auth, authorize('student', 'user'), addressController.deleteAddress);
router.patch('/addresses/:id/default', auth, authorize('student', 'user'), addressController.setDefaultAddress);

module.exports = router;
