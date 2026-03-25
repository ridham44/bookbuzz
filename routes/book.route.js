const express = require('express');
const controller = require('../controllers/book.controller');
const validation = require('../validation/book.validation');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/', auth, validation.validateCreateBook, controller.createBook);
router.get('/', auth,controller.getBooks);
router.get('/hierarchy',auth, controller.getHierarchyAdvanced);
router.get('/:id', auth,controller.getBookById);
router.put('/:id', auth,validation.validateUpdateBook, controller.updateBook);
router.delete('/:id', auth,controller.deleteBook);

module.exports = router;
