const mongoose = require('mongoose');

exports.registerStudentValidation = (body) => {
    const {
        studentId,
        fullName,
        email,
        phone,
        dateOfBirth,
        gender,
        universityId,
        collegeId,
        departmentId,
        branchId,
        enrollmentDate,
        currentSemester,
    } = body;

    if (
        !studentId ||
        !fullName ||
        !email ||
        !phone ||
        !dateOfBirth ||
        !gender ||
        !universityId ||
        !collegeId ||
        !departmentId ||
        !branchId ||
        !enrollmentDate ||
        !currentSemester
    ) {
        return 'All required fields must be provided';
    }

    const validGenders = ['Male', 'Female', 'Other'];
    if (!validGenders.includes(gender)) {
        return 'Invalid gender';
    }

    if (!mongoose.Types.ObjectId.isValid(universityId)) {
        return 'Invalid university id';
    }

    if (!mongoose.Types.ObjectId.isValid(collegeId)) {
        return 'Invalid college id';
    }

    if (!mongoose.Types.ObjectId.isValid(departmentId)) {
        return 'Invalid department id';
    }

    if (!mongoose.Types.ObjectId.isValid(branchId)) {
        return 'Invalid branch id';
    }

    if (isNaN(Number(currentSemester)) || Number(currentSemester) < 1 || Number(currentSemester) > 12) {
        return 'Current semester must be between 1 and 12';
    }

    if (body.completedCredits && isNaN(Number(body.completedCredits))) {
        return 'Completed credits must be a number';
    }

    if (body.totalCredits && isNaN(Number(body.totalCredits))) {
        return 'Total credits must be a number';
    }

    return null;
};
