const mongoose = require('mongoose');
const Student = require('../models/student.model');
const University = require('../models/university.model');
const College = require('../models/college.model');
const Department = require('../models/department.model');
const Branch = require('../models/branch.model');
const status = require('../utils/statusCodes');
const StudentOtp = require('../models/otp.model');
const jwt = require('jsonwebtoken');
const { sendOtp, resendOtp, verifyOtp, generateToken } = require('./otp.controller');
const uploadToImagekit = require('../utils/uploadToImagekit');
const { getStudentImageUrl } = require('../utils/imageUrl');
const LogLogin = require('../models/session.model');
const TradeOrder = require('../models/tradeOrder.model');
const Notification = require('../models/notification.model');


exports.sendRegisterOtp = async (req, res) => {
    try {
        const { fullName, email, phone, dateOfBirth, gender, city, state, country, pincode, permanentAddress } = req.body;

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

        const existingPhone = await Student.findOne({
            phone,
            deletedAt: null,
        });

        if (existingPhone) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Phone already exists',
            });
        }

        let profileImage = null;

        if (req.file) {
            imageData = await uploadToImagekit(req.file, '/students');
        }

        console.log('Image upload result:', imageData);
        const registrationData = {
            fullName,
            email: email.toLowerCase(),
            phone,
            dateOfBirth,
            gender,
            city,
            state,
            country: country || 'India',
            pincode,
            permanentAddress,
            profileImage: imageData ? imageData.fileName : null,
        };

        const result = await sendOtp(phone, 'register', registrationData);

        return res.status(status.OK).json({
            success: true,
            message: 'OTP sent successfully',
            data: {
                phone,
                otp: result.otp, // remove in production
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.resendRegisterOtp = async (req, res) => {
    try {
        const { phone } = req.body;

        if (!phone) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Phone is required',
            });
        }

        const result = await resendOtp(phone, 'register');

        if (!result.success) {
            return res.status(status.BadRequest).json(result);
        }

        return res.status(status.OK).json({
            success: true,
            message: 'OTP resent successfully',
            data: {
                phone,
                otp: result.otp, // remove in production
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.verifyRegisterOtp = async (req, res) => {
    try {
        const { phone, otp } = req.body;

        const result = await verifyOtp(phone, otp, 'register');

        if (!result.success) {
            return res.status(status.BadRequest).json(result);
        }

        const registrationData = result.registrationData;

        if (!registrationData) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Registration data not found',
            });
        }

        if (registrationData.studentId) {
            const existingByStudentId = await Student.findOne({
                studentId: registrationData.studentId,
                deletedAt: null,
            });

            if (existingByStudentId) {
                return res.status(status.Conflict).json({
                    success: false,
                    message: 'Student id already exists',
                });
            }
        }

        if (registrationData.email) {
            const existingByEmail = await Student.findOne({
                email: registrationData.email,
                deletedAt: null,
            });

            if (existingByEmail) {
                return res.status(status.Conflict).json({
                    success: false,
                    message: 'Email already exists',
                });
            }
        }

        if (registrationData.phone) {
            const existingByPhone = await Student.findOne({
                phone: registrationData.phone,
                deletedAt: null,
            });

            if (existingByPhone) {
                return res.status(status.Conflict).json({
                    success: false,
                    message: 'Phone already exists',
                });
            }
        }

        const student = await Student.create({
            ...registrationData,
            isPhoneVerified: true,
            academicDetailsCompleted: false,
            status: 'Active',
        });

        // Trigger notification for admin
        await Notification.create({
            title: 'New Student Registered',
            message: `A new student, ${student.fullName} (${student.email || 'No email'}), has registered.`,
            type: 'new_registration',
            target: 'admin',
            studentId: student._id,
        });

        return res.status(status.CREATED).json({
            success: true,
            message: 'Student registered successfully',
            data: student,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
exports.addAcademicDetails = async (req, res) => {
    try {
        const studentId = req.user.id;

        const {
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
        } = req.body;

        const student = await Student.findOne({
            _id: studentId,
            deletedAt: null,
        });

        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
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

        student.universityId = universityId;
        student.universityName = university.name;
        student.collegeId = collegeId;
        student.collegeName = college.name;
        student.collegeCode = college.code || null;
        student.departmentId = departmentId;
        student.departmentName = department.name;
        student.branchId = branchId;
        student.branchName = branch.name;
        student.branchCode = branch.code || null;
        student.courseMajor = courseMajor || null;
        student.facultyAdvisor = facultyAdvisor || null;
        student.enrollmentDate = enrollmentDate;
        student.currentSemester = currentSemester;
        student.completedCredits = completedCredits || 0;
        student.totalCredits = totalCredits || 0;
        student.academicDetailsCompleted = true;

        await student.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Academic details added successfully',
            data: student,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.sendLoginOtp = async (req, res) => {
    try {
        const { phone } = req.body;

        const student = await Student.findOne({
            phone,
            deletedAt: null,
        });

        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
            });
        }

        const result = await sendOtp(phone, 'login');

        return res.status(status.OK).json({
            success: true,
            message: 'Login OTP sent successfully',
            data: {
                phone,
                otp: result.otp, // remove in production
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
exports.resendLoginOtp = async (req, res) => {
    try {
        const { phone } = req.body;

        const result = await resendOtp(phone, 'login');

        if (!result.success) {
            return res.status(status.BadRequest).json(result);
        }

        return res.status(status.OK).json({
            success: true,
            message: 'OTP resent successfully',
            data: {
                phone,
                otp: result.otp, // remove in production
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.verifyLoginOtp = async (req, res) => {
    try {
        const { phone, otp, deviceId, deviceType } = req.body;

        const result = await verifyOtp(phone, otp, 'login');

        if (!result.success) {
            return res.status(status.BadRequest).json({
                success: false,
                message: result.message,
            });
        }

        const student = await Student.findOne({
            phone,
            deletedAt: null,
        });

        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
            });
        }

        const isAdmin = student.role === 'admin';

        const token = generateToken({
            id: student._id,
            phone: student.phone,
            role: student.role || 'student',
            isAdmin,
            deviceId,
        });

        const loginCount = await LogLogin.countDocuments({ userId: student._id, isLogin: true });
        const isfirsttime = loginCount === 0;

        await LogLogin.create({
            userId: student._id,
            isAdmin,
            ipAddress: req.ip || req.connection.remoteAddress || null,
            browserDetail: req.headers['user-agent'] || null,
            isLogin: true,
            deviceType: deviceType || 'mobile',
            deviceId: deviceId || null,
            token,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Login successful',
            token,
            isfirsttime,
            data: student,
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
                profileImage: getStudentImageUrl(student.profileImage),
            },
            academicProfile: {
                universityId: student.universityId,
                university: student.universityName,
                affiliatedCollege: student.collegeName,
                collegeId: student.collegeId || null,
                department: student.departmentName,
                departmentId: student.departmentId || null,
                branch: student.branchName,
                branchId: student.branchId || null,
                courseMajor: student.courseMajor,
                facultyAdvisor: student.facultyAdvisor,
                enrollmentDate: student.enrollmentDate,
                currentSemester: student.currentSemester,
                completedCredits: student.completedCredits,
                totalCredits: student.totalCredits,
                collegeCode: student.collegeCode || null,
                branchCode: student.branchCode || null,
                creditSummary: `${student.completedCredits || 0} / ${student.totalCredits || 0}`,
                status: student.status,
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
        const { search, status: statusFilter, page, limit } = req.query;

        let filter = { deletedAt: null };

        if (search) {
            filter.$or = [
                { fullName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } },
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

        const totalStudents = await Student.countDocuments({ deletedAt: null });
        const activeStudents = await Student.countDocuments({
            deletedAt: null,
            status: 'Active',
        });
        const inactiveStudents = await Student.countDocuments({
            deletedAt: null,
            status: 'Inactive',
        });

        let query = Student.find(filter)
            .select('fullName courseMajor currentSemester universityName collegeName city country  status createdAt profileImage')
            .sort({ createdAt: -1 });

        let currentPage = null;
        let currentLimit = null;
        let filteredTotal = await Student.countDocuments(filter);

        if (page && limit) {
            const pageNumber = Number(page);
            const limitNumber = Number(limit);
            const skip = (pageNumber - 1) * limitNumber;

            query = query.skip(skip).limit(limitNumber);
            currentPage = pageNumber;
            currentLimit = limitNumber;
        }
        const students = await query;

        // Fetch order counts for all students in the current page/result set
        const studentIds = students.map((s) => s._id);
        let orderCountMap = {};
        if (studentIds.length > 0) {
            const counts = await TradeOrder.aggregate([
                { $match: { studentId: { $in: studentIds }, deletedAt: null } },
                { $group: { _id: '$studentId', count: { $sum: 1 } } },
            ]);

            counts.forEach((c) => {
                orderCountMap[c._id.toString()] = c.count;
            });
        }

        const updatedStudents = students.map((student) => ({
            ...student.toObject(),
            profileImage: getStudentImageUrl(student.profileImage),
            orderCount: orderCountMap[student._id.toString()] || 0,
        }));

        return res.status(status.OK).json({
            success: true,
            meta: {
                totalStudents,
                activeStudents,
                inactiveStudents,
                filteredTotal,
            },
            ...(currentPage && currentLimit
                ? {
                      page: currentPage,
                      limit: currentLimit,
                      totalPages: Math.ceil(filteredTotal / currentLimit),
                  }
                : {}),
            data: updatedStudents,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
