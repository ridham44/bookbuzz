const express = require('express');
const auth = require('../middleware/auth.middleware');
const controller = require('../controllers/student.controller');
const paymentMethodController = require('../controllers/paymentMethod.controller');
const notificationController = require('../controllers/notification.controller');
const uploadStudentImage = require('../utils/multer');
const authorize = require('../middleware/authorize.middleware');

const router = express.Router();

const {
    sendRegisterOtpValidation,
    phoneValidation,
    otpValidation,
    addAcademicDetailsValidation,
} = require('../validation/student.validation');

const {
    addBankDetailsValidation,
    updateBankDetailsValidation,
    addUPIValidation,
    setPaymentPreferenceValidation,
} = require('../validation/paymentMethod.validation');

router.post('/send-register-otp', uploadStudentImage.single('profileImage'), sendRegisterOtpValidation, controller.sendRegisterOtp);

router.post('/resend-register-otp', phoneValidation, controller.resendRegisterOtp);

router.post('/verify-register-otp', otpValidation, controller.verifyRegisterOtp);

router.post('/send-login-otp', phoneValidation, controller.sendLoginOtp);

router.post('/resend-login-otp', phoneValidation, controller.resendLoginOtp);

router.post('/verify-login-otp', otpValidation, controller.verifyLoginOtp);

router.put('/academic-details', auth, authorize('student'), addAcademicDetailsValidation, controller.addAcademicDetails);

// Payment Method Routes (Student)
router.post('/payment-methods/bank', auth, authorize('student'), addBankDetailsValidation, paymentMethodController.addBankDetails);
router.put('/payment-methods/bank', auth, authorize('student'), updateBankDetailsValidation, paymentMethodController.updateBankDetails);
router.delete('/payment-methods/bank', auth, authorize('student'), paymentMethodController.deleteBankDetails);

router.post('/payment-methods/upi', auth, authorize('student'), addUPIValidation, paymentMethodController.addUPIId);
router.put('/payment-methods/upi', auth, authorize('student'), addUPIValidation, paymentMethodController.updateUPIId);
router.delete('/payment-methods/upi', auth, authorize('student'), paymentMethodController.deleteUPI);

router.get('/payment-methods', auth, authorize('student'), paymentMethodController.getPaymentMethods);
router.patch('/payment-methods/preference', auth, authorize('student'), setPaymentPreferenceValidation, paymentMethodController.setPreferredPaymentMethod);

// Notification Routes (Student)
router.get('/notifications', auth, authorize('student'), notificationController.getStudentNotifications);
router.patch('/notifications/read-all', auth, authorize('student'), notificationController.markAllStudentNotificationsRead);
router.patch('/notifications/:id/read', auth, authorize('student'), notificationController.markStudentNotificationRead);
router.delete('/notifications/:id', auth, authorize('student'), notificationController.deleteStudentNotification);

router.get('/:id', auth, authorize('admin', 'user', 'student'), controller.getStudentById);
router.get('/', auth, authorize('admin', 'user'), controller.getStudents);

module.exports = router;
