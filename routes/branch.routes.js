const express = require('express');
const router = express.Router();

const branchController = require('../controllers/branch.controller');
const { validateCreateBranch, validateUpdateBranch } = require('../validation/branch.validation');

router.post('/', validateCreateBranch, branchController.createBranch);
router.get('/', branchController.getBranches);
router.get('/:id', branchController.getBranchById);
router.put('/:id', validateUpdateBranch, branchController.updateBranch);
router.delete('/:id', branchController.deleteBranch);

module.exports = router;
