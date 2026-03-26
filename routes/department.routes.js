const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const departmentController = require('../controllers/department.controller');
const { validateCreateDepartment, validateUpdateDepartment } = require('../validation/department.validation');

router.post('/', auth, validateCreateDepartment, departmentController.createDepartment);
router.get('/', auth, departmentController.getDepartments);
router.get('/:id', auth, departmentController.getDepartmentById);
router.put('/:id', auth, validateUpdateDepartment, departmentController.updateDepartment);
router.delete('/:id', auth, departmentController.deleteDepartment);

module.exports = router;
