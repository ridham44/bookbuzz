const express = require('express');
const auth = require('../middleware/auth.middleware');
const controller = require('../controllers/student.controller');
const uploadStudentImage = require('../utils/multer');

const router = express.Router();

const {
    sendRegisterOtpValidation,
    phoneValidation,
    otpValidation,
    addAcademicDetailsValidation,
} = require('../validation/student.validation');

router.post('/send-register-otp', uploadStudentImage.single('profileImage'), sendRegisterOtpValidation, controller.sendRegisterOtp);

router.post('/resend-register-otp', phoneValidation, controller.resendRegisterOtp);

router.post('/verify-register-otp', otpValidation, controller.verifyRegisterOtp);

router.post('/send-login-otp', phoneValidation, controller.sendLoginOtp);

router.post('/resend-login-otp', phoneValidation, controller.resendLoginOtp);

router.post('/verify-login-otp', otpValidation, controller.verifyLoginOtp);

router.put('/academic-details', auth, addAcademicDetailsValidation, controller.addAcademicDetails);

router.get('/:id', auth, controller.getStudentById);
router.get('/', auth, controller.getStudents);

module.exports = router;
