const express = require('express');
const controller = require('../controllers/book.controller');
const validation = require('../validation/book.validation');
const auth = require('../middleware/auth.middleware');
const uploadBookImage = require('../utils/multer');
const authorize = require('../middleware/authorize.middleware');

const router = express.Router();

router.post(
    '/',
    auth,
    authorize('admin', 'user'),
    uploadBookImage.single('coverImage'),
    validation.validateCreateBook,
    controller.createBook,
);

router.get('/', auth, authorize('admin', 'user', 'student'), controller.getBooks);
router.get('/hierarchy', auth, authorize('admin', 'user'), controller.getHierarchyAdvanced);
router.get('/list', auth, authorize('admin', 'user', 'student'), controller.getBookList);
router.get('/bundles/:id', auth, authorize('admin', 'user', 'student'), controller.getBundleById);
router.get('/:id', auth, authorize('admin', 'user', 'student'), controller.getBookById);
router.put(
    '/:id',
    auth,
    authorize('admin', 'user'),
    uploadBookImage.single('coverImage'),
    validation.validateUpdateBook,
    controller.updateBook,
);
router.delete('/:id', auth, authorize('admin'), controller.deleteBook);

module.exports = router;

module.exports = router;
