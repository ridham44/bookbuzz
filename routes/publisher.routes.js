const express = require('express');
const auth = require('../middleware/auth.middleware');
const controller = require('../controllers/publisher.controller');
const authorize = require('../middleware/authorize.middleware');
const { validateCreatePublisher, validateUpdatePublisher } = require('../validation/publisher.validation');

const router = express.Router();

router.post('/', auth, authorize('admin', 'user'), validateCreatePublisher, controller.createPublisher);

router.get('/', auth, authorize('admin', 'user'), controller.getPublishers);

router.get('/:id', auth, authorize('admin', 'user'), controller.getPublisherById);

router.put('/:id', auth, authorize('admin', 'user'), validateUpdatePublisher, controller.updatePublisher);

router.delete('/:id', auth, authorize('admin'), controller.deletePublisher);

module.exports = router;
