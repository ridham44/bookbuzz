const express = require('express');
const controller = require('../controllers/book.controller');
const validation = require('../validation/book.validation');
const auth = require('../middleware/auth.middleware');
const uploadBookImage = require('../utils/multer');

const router = express.Router();

router.post('/', auth, uploadBookImage.single('coverImage'), validation.validateCreateBook, controller.createBook);

router.get('/', auth, controller.getBooks);
router.get('/hierarchy', auth, controller.getHierarchyAdvanced);
router.get('/list', controller.getBookList);
router.get('/:id', auth, controller.getBookById);
router.put('/:id', auth, uploadBookImage.single('coverImage'), validation.validateUpdateBook, controller.updateBook);
router.delete('/:id', auth, controller.deleteBook);

module.exports = router;

module.exports = router;
