const express = require('express');
const auth = require('../middleware/auth.middleware');
const controller = require('../controllers/student.controller');
const uploadStudentImage = require('../utils/multer');

const router = express.Router();

router.post('/register', auth, uploadStudentImage.single('profileImage'), controller.registerStudent);
router.post('/login', controller.loginStudent);
router.get('/:id', auth, controller.getStudentById);
router.get('/', auth, controller.getStudents);

module.exports = router;
