const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');
const departmentController = require('../controllers/department.controller');
const { validateCreateDepartment, validateUpdateDepartment } = require('../validation/department.validation');

router.post('/', auth, authorize('admin', 'user'), validateCreateDepartment, departmentController.createDepartment);
router.get('/', auth, authorize('admin', 'student'), departmentController.getDepartments);
router.get('/:id', auth, authorize('admin', 'user'), departmentController.getDepartmentById);
router.put('/:id', auth, authorize('admin', 'user'), validateUpdateDepartment, departmentController.updateDepartment);
router.delete('/:id', auth, authorize('admin'), departmentController.deleteDepartment);

module.exports = router;
