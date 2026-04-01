const express = require('express');
const auth = require('../middleware/auth.middleware');
const controller = require('../controllers/userBook.controller');
const cartController = require('../controllers/userCart.controller');

const router = express.Router();

router.get('/books', controller.getPublicBooks);
router.get('/books/academic', auth, controller.getBooksForLoggedInStudent);

router.post('/cart', auth, cartController.addToCart);
router.get('/cart', auth, cartController.getMyCart);
router.put('/cart/:bookId', auth, cartController.updateCartItemQuantity);
router.delete('/cart/:bookId', auth, cartController.removeCartItem);
router.delete('/cart', auth, cartController.clearCart);

module.exports = router;
