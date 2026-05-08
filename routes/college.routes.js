const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');
const collegeController = require('../controllers/college.controller');
const { validateCreateCollege, validateUpdateCollege } = require('../validation/college.validation');

router.post('/', auth, authorize('admin', 'user'), validateCreateCollege, collegeController.createCollege);
router.get('/', auth, authorize('admin', 'student'), collegeController.getColleges);
router.get('/:id', auth, authorize('admin', 'user'), collegeController.getCollegeById);
router.put('/:id', auth, authorize('admin', 'user'), validateUpdateCollege, collegeController.updateCollege);
router.delete('/:id', auth, authorize('admin'), collegeController.deleteCollege);

module.exports = router;
