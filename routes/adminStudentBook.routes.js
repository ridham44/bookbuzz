const express = require('express');
const router = express.Router();

const controller = require('../controllers/adminStudentBook.controller');
const validation = require('../validation/adminStudentBook.validation');
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');
const upload = require('../utils/multer');

router.get(
    '/',
    auth,
    authorize('admin'),
    controller.getAllStudentBooksForAdmin,
);

router.get(
    '/items',
    auth,
    authorize('admin'),
    controller.getAdminStudentInventory,
);

router.get(
    '/bundles',
    auth,
    authorize('admin'),
    controller.getAllStudentBookBundlesForAdmin,
);

router.post(
    '/bundles',
    auth,
    authorize('admin'),
    upload.single('bundleImage'),
    validation.validateCreateAdminStudentBookBundle,
    controller.createAdminStudentBookBundle,
);

router.get(
    '/:id',
    auth,
    authorize('admin'),
    controller.getStudentBookByIdForAdmin,
);

router.get(
    '/bundles/:id',
    auth,
    authorize('admin'),
    controller.getStudentBookBundleByIdForAdmin,
);

router.patch(
    '/:id/review',
    auth,
    authorize('admin'),
    validation.validateReviewStudentBook,
    controller.reviewStudentBook,
);

router.patch(
    '/items/:itemType/:id/review',
    auth,
    authorize('admin'),
    validation.validateReviewStudentBook,
    controller.reviewAdminStudentInventoryItem,
);

router.patch(
    '/bundles/:id/review',
    auth,
    authorize('admin'),
    validation.validateReviewStudentBookBundle,
    controller.reviewStudentBookBundle,
);

router.delete(
    '/bundles/:id',
    auth,
    authorize('admin'),
    controller.deleteStudentBookBundleForAdmin,
);

module.exports = router;