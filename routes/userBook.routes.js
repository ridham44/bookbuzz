const express = require('express');
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');
const controller = require('../controllers/userBook.controller');
const cartController = require('../controllers/userCart.controller');

const router = express.Router();

router.get('/books', controller.getPublicBooks);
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

module.exports = router;
