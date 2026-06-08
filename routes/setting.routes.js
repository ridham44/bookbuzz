const express = require('express');
const router = express.Router();
const settingController = require('../controllers/setting.controller');
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');

router.get('/sell-book-margin', settingController.getSellBookMargin);
router.put('/sell-book-margin', auth, authorize('admin'), settingController.setSellBookMargin);

module.exports = router;
