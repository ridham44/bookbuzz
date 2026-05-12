const express = require('express');
const router = express.Router();

const controller = require('../controllers/studentBook.controller');
const validation = require('../validation/studentBook.validation');
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');
const upload = require('../utils/multer');

router.post('/', auth, authorize('student'), upload.array('images', 4), validation.validateCreateStudentBook, controller.createStudentBook);

router.post(
    '/bundle',
    auth,
    authorize('student'),
    upload.array('images', 40),
    validation.validateCreateStudentBookBundle,
    controller.createStudentBookBundle,
);

router.get('/my-books', auth, authorize('student'), controller.getMyStudentBooks);

router.get('/bundles', auth, authorize('student'), controller.getMyStudentBookBundles);

router.get('/bundles/:id', auth, authorize('student'), controller.getMyStudentBookBundleById);

router.patch(
    '/bundles/:id/status',
    auth,
    authorize('student'),
    validation.validateChangeStudentBookBundleStatus,
    controller.changeMyStudentBookBundleStatus,
);

router.get('/my-books/:id', auth, authorize('student'), controller.getMyStudentBookById);

router.put(
    '/:id',
    auth,
    authorize('student'),
    upload.array('images', 4),
    validation.validateUpdateStudentBook,
    controller.updateMyStudentBook,
);

router.patch('/:id/status', auth, authorize('student'), validation.validateChangeStudentBookStatus, controller.changeMyStudentBookStatus);

router.delete('/:id', auth, authorize('student'), controller.deleteMyStudentBook);

module.exports = router;
