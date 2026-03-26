const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const collegeController = require('../controllers/college.controller');
const { validateCreateCollege, validateUpdateCollege } = require('../validation/college.validation');

router.post('/', auth, validateCreateCollege, collegeController.createCollege);
router.get('/', auth, collegeController.getColleges);
router.get('/:id', auth, collegeController.getCollegeById);
router.put('/:id', auth, validateUpdateCollege, collegeController.updateCollege);
router.delete('/:id', auth, collegeController.deleteCollege);

module.exports = router;
