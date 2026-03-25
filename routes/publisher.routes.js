const express = require('express');
const auth = require('../middleware/auth.middleware');
const controller = require('../controllers/publisher.controller');
const {validateCreatePublisher,validateUpdatePublisher} = require('../validation/publisher.validation');

const router = express.Router();

router.post('/',auth, validateCreatePublisher, controller.createPublisher);

router.get('/',auth, controller.getPublishers);

router.get('/:id',auth, controller.getPublisherById);

router.put('/:id', auth,validateUpdatePublisher, controller.updatePublisher);

router.delete('/:id', auth,controller.deletePublisher);

module.exports = router;
