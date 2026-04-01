const express = require('express');
const controller = require('../controllers/purchase.controller');
const auth = require('../middlewares/auth');

const router = express.Router();

router.post('/', auth, controller.createPurchase);
router.put('/:id', auth, controller.updatePurchase);
router.get('/', controller.getPurchases);
router.get('/:id', controller.getPurchaseById);
router.delete('/:id', auth, controller.deletePurchase);

module.exports = router;
