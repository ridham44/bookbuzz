const express = require('express');
const router = express.Router();

router.use('/admin', require('./admin.route'));
router.use('/publishers', require('./publisher.routes'));
router.use('/books', require('./book.route'));
router.use('/universities', require('./university.route'));
router.use('/colleges', require('./college.routes'));
router.use('/departments', require('./department.routes'));
router.use('/branches', require('./branch.routes'));
router.use('/students', require('./student.routes'));
router.use('/users', require('./userBook.routes'));
router.use('/purchases', require('./purchase.routes'));
router.use('/student-books', require('./studentBook.routes'));
router.use('/admin-student-books', require('./adminStudentBook.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/policies', require('./policy.routes'));
router.use('/settings', require('./setting.routes'));

module.exports = router;
