const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');
const universityController = require('../controllers/university.controller');
const { validateCreateUniversity, validateUpdateUniversity } = require('../validation/university.validation');

router.post('/', auth, authorize('admin', 'user'), validateCreateUniversity, universityController.createUniversity);
router.get('/', auth, authorize('admin', 'student'), universityController.getUniversities);
router.get('/:id', auth, authorize('admin', 'user'), universityController.getUniversityById);
router.put('/:id', auth, authorize('admin', 'user'), validateUpdateUniversity, universityController.updateUniversity);
router.delete('/:id', auth, authorize('admin'), universityController.deleteUniversity);

module.exports = router;
