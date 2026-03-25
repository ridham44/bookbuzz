const express = require('express');

const adminRoutes = require('./admin.route');
const publisherRoutes = require('./publisher.routes');
const bookRoutes = require('./book.route');

const router = express.Router();

router.use('/admin', adminRoutes);
router.use('/publishers', publisherRoutes);
router.use('/books', bookRoutes);

module.exports = router;
