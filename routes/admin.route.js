const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const adminController = require('../controllers/admin.controller');
const { registerValidation, loginValidation, changePasswordValidation } = require('../validation/admin.validation');

router.get('/logs',adminController.getLogLoginList);
router.post('/register', registerValidation, adminController.register);
router.post('/login', loginValidation, adminController.login);
router.post('/change-password', auth, changePasswordValidation, adminController.changePassword);
router.post('/logout', auth, adminController.logout);
module.exports = router;
