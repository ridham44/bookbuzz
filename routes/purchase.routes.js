const express = require('express');
const controller = require('../controllers/purchase.controller');
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');

const router = express.Router();

router.post('/', auth, authorize('admin', 'user', 'student'), controller.createPurchase);
router.put('/:id', auth, authorize('admin', 'user', 'student'), controller.updatePurchase);
router.get('/', auth, authorize('admin', 'user', 'student'), controller.getPurchases);
router.get('/:id', auth, authorize('admin', 'user', 'student'), controller.getPurchaseById);
router.delete('/:id', auth, authorize('admin', 'user', 'student'), controller.deletePurchase);

module.exports = router;
