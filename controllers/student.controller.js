const mongoose = require('mongoose');
const Student = require('../models/student.model');
const University = require('../models/university.model');
const College = require('../models/college.model');
const Department = require('../models/department.model');
const Branch = require('../models/branch.model');
const status = require('../utils/statusCodes');

exports.registerStudent = async (req, res) => {
    try {
        const validationMessage = registerStudentValidation(req.body);

        if (validationMessage) {
            return res.status(status.BadRequest).json({
                success: false,
                message: validationMessage,
            });
        }

        const {
            studentId,
            fullName,
            email,
            password,
            phone,
            dateOfBirth,
            gender,
            city,
            state,
            country,
            pincode,
            permanentAddress,
            universityId,
            collegeId,
            departmentId,
            branchId,
            courseMajor,
            facultyAdvisor,
            enrollmentDate,
            currentSemester,
            completedCredits,
            totalCredits,
            status: studentStatus,
        } = req.body;

        const existingStudentId = await Student.findOne({
            studentId,
            deletedAt: null,
        });

        if (existingStudentId) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Student id already exists',
            });
        }

        const existingEmail = await Student.findOne({
            email: email.toLowerCase(),
            deletedAt: null,
        });

        if (existingEmail) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Email already exists',
            });
        }

        const university = await University.findOne({
            _id: universityId,
            deletedAt: null,
        });

        if (!university) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'University not found',
            });
        }

        const college = await College.findOne({
            _id: collegeId,
            universityId,
            deletedAt: null,
        });

        if (!college) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'College not found for selected university',
            });
        }

        const department = await Department.findOne({
            _id: departmentId,
            collegeId,
            deletedAt: null,
        });

        if (!department) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Department not found for selected college',
            });
        }

        const branch = await Branch.findOne({
            _id: branchId,
            departmentId,
            deletedAt: null,
        });

        if (!branch) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Branch not found for selected department',
            });
        }

        let profileImage = null;

        if (req.file) {
            profileImage = `/uploads/students/${req.file.filename}`;
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        const student = await Student.create({
            studentId,
            fullName,
            email: email.toLowerCase(),
            phone,
            password: hashedPassword,
            dateOfBirth,
            gender,
            city,
            state,
            country: country || 'India',
            pincode,
            permanentAddress,
            profileImage,
            universityId,
            universityName: university.name,
            collegeId,
            collegeName: college.name,
            collegeCode: college.code || null,
            departmentId,
            departmentName: department.name,
            branchId,
            branchName: branch.name,
            branchCode: branch.code || null,
            courseMajor,
            facultyAdvisor,
            enrollmentDate,
            currentSemester,
            completedCredits: completedCredits || 0,
            totalCredits: totalCredits || 0,
            status: studentStatus || 'Active',
        });

        return res.status(status.CREATED).json({
            success: true,
            message: 'Student registered successfully',
            data: student,
        });
    } catch (error) {
        if (error instanceof mongoose.Error.ValidationError) {
            return res.status(status.BadRequest).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.loginStudent = async (req, res) => {
    try {
        const { email, password } = req.body;

        const student = await Student.findOne({
            email: email.toLowerCase(),
            deletedAt: null,
        });

        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
            });
        }

        if (student.status !== 'Active') {
            return res.status(status.Forbidden).json({
                success: false,
                message: 'Student account is inactive',
            });
        }

        const isPasswordMatch = await bcrypt.compare(password, student.password);

        if (!isPasswordMatch) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid password',
            });
        }

        const token = jwt.sign(
            {
                id: student._id,
                email: student.email,
                role: 'student',
            },
            process.env.JWT_SECRET,
            { expiresIn: '7d' },
        );

        return res.status(status.OK).json({
            success: true,
            message: 'Student login successfully',
            token,
            data: {
                id: student._id,
                studentId: student.studentId,
                fullName: student.fullName,
                email: student.email,
                phone: student.phone,
                profileImage: student.profileImage,
                universityId: student.universityId,
                universityName: student.universityName,
                collegeId: student.collegeId,
                collegeName: student.collegeName,
                departmentId: student.departmentId,
                departmentName: student.departmentName,
                branchId: student.branchId,
                branchName: student.branchName,
                currentSemester: student.currentSemester,
                status: student.status,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
exports.getStudentById = async (req, res) => {
    try {
        const student = await Student.findOne({
            _id: req.params.id,
            deletedAt: null,
        }).select('-password');

        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
            });
        }

        const data = {
            personalInformation: {
                fullLegalName: student.fullName,
                emailAddress: student.email,
                phoneNumber: student.phone,
                dateOfBirth: student.dateOfBirth,
                gender: student.gender,
                city: student.city,
                state: student.state,
                country: student.country,
                pincode: student.pincode,
                permanentAddress: student.permanentAddress,
                profileImage: student.profileImage,
            },
            academicProfile: {
                universityId: student.universityId,
                university: student.universityName,
                affiliatedCollege: student.collegeName,
                collegeId: student.collegeCode || null,
                department: student.departmentName,
                branch: student.branchName,
                branchId: student.branchCode || null,
                courseMajor: student.courseMajor,
                facultyAdvisor: student.facultyAdvisor,
                enrollmentDate: student.enrollmentDate,
                currentSemester: student.currentSemester,
                completedCredits: student.completedCredits,
                totalCredits: student.totalCredits,
                creditSummary: `${student.completedCredits || 0} / ${student.totalCredits || 0}`,
                status: student.status,
                studentId: student.studentId,
            },
        };

        return res.status(status.OK).json({
            success: true,
            data,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
exports.getStudents = async (req, res) => {
    try {
        const { search, status: statusFilter, page = 1, limit = 10 } = req.query;

        let filter = { deletedAt: null };

        if (search) {
            filter.$or = [
                { fullName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } },
                { studentId: { $regex: search, $options: 'i' } },
                { universityName: { $regex: search, $options: 'i' } },
                { collegeName: { $regex: search, $options: 'i' } },
                { departmentName: { $regex: search, $options: 'i' } },
                { branchName: { $regex: search, $options: 'i' } },
            ];
        }

        if (statusFilter) {
            if (!['Active', 'Inactive'].includes(statusFilter)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid status filter',
                });
            }

            filter.status = statusFilter;
        }

        const skip = (page - 1) * limit;

        const total = await Student.countDocuments(filter);

        const students = await Student.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit));

        return res.status(status.OK).json({
            success: true,
            total,
            page: Number(page),
            limit: Number(limit),
            data: students,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
