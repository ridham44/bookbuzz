const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');
const branchController = require('../controllers/branch.controller');
const { validateCreateBranch, validateUpdateBranch } = require('../validation/branch.validation');

router.post('/', auth, authorize('admin', 'student'), validateCreateBranch, branchController.createBranch);
router.get('/', auth, authorize('admin', 'student'), branchController.getBranches);
router.get('/:id', auth, authorize('admin', 'student'), branchController.getBranchById);
router.put('/:id', auth, authorize('admin', 'student'), validateUpdateBranch, branchController.updateBranch);
router.delete('/:id', auth, authorize('admin'), branchController.deleteBranch);

module.exports = router;
