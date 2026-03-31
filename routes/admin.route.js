const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { registerValidation, loginValidation, changePasswordValidation } = require('../validation/admin.validation');

router.post('/register', registerValidation, adminController.register);
router.post('/login', loginValidation, adminController.login);
router.post('/change-password', changePasswordValidation, adminController.changePassword);
module.exports = router;
