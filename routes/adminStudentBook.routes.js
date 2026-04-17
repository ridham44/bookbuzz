const express = require('express');
const router = express.Router();

const controller = require('../controllers/adminStudentBook.controller');
const validation = require('../validation/adminStudentBook.validation');
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');

router.get(
    '/',
    auth,
    authorize('admin'),
    controller.getAllStudentBooksForAdmin,
);

router.get(
    '/:id',
    auth,
    authorize('admin'),
    controller.getStudentBookByIdForAdmin,
);

router.patch(
    '/:id/review',
    auth,
    authorize('admin'),
    validation.validateReviewStudentBook,
    controller.reviewStudentBook,
);

module.exports = router;