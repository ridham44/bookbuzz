const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const universityController = require('../controllers/university.controller');
const { validateCreateUniversity, validateUpdateUniversity } = require('../validation/university.validation');


router.post('/', auth, validateCreateUniversity, universityController.createUniversity);
router.get('/', auth, universityController.getUniversities);
router.get('/:id', auth, universityController.getUniversityById);
router.put('/:id', auth, validateUpdateUniversity, universityController.updateUniversity);
router.delete('/:id', auth, universityController.deleteUniversity);

module.exports = router;
