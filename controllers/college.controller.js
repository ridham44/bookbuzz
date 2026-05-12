const mongoose = require('mongoose');
const College = require('../models/college.model');
const University = require('../models/university.model');
const Department = require('../models/department.model');
const Branch = require('../models/branch.model');
const status = require('../utils/statusCodes');

exports.createCollege = async (req, res) => {
    try {
        const { name, universityId, country, state, city, pincode, address, contactName, email, phone, status: collegeStatus } = req.body;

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

        let college = await College.findOne({
            name,
            universityId,
            deletedAt: null,
        });

        if (college) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'College already exists in this university',
            });
        }

        college = await College.create({
            name,
            universityId,
            country,
            state,
            city,
            pincode,
            address,
            contactName,
            email,
            phone,
            status: collegeStatus,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'College added successfully',
            data: college,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getColleges = async (req, res) => {
    try {
        const { search, status: statusFilter, universityId, page, limit } = req.query;

        let matchFilter = { deletedAt: null };

        if (search) {
            matchFilter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { city: { $regex: search, $options: 'i' } },
                { state: { $regex: search, $options: 'i' } },
                { country: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { contactName: { $regex: search, $options: 'i' } },
            ];
        }

        if (statusFilter) {
            const validStatus = ['Active', 'Inactive'];

            if (!validStatus.includes(statusFilter)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid status filter',
                });
            }

            matchFilter.status = statusFilter;
        }

        if (universityId) {
            if (!mongoose.Types.ObjectId.isValid(universityId)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid university id',
                });
            }

            matchFilter.universityId = new mongoose.Types.ObjectId(universityId);
        }

        let collegePipeline = [
            {
                $lookup: {
                    from: 'universities',
                    localField: 'universityId',
                    foreignField: '_id',
                    as: 'university',
                },
            },
            {
                $unwind: {
                    path: '$university',
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $project: {
                    name: 1,
                    universityId: 1,
                    country: 1,
                    state: 1,
                    city: 1,
                    pincode: 1,
                    address: 1,
                    contactName: 1,
                    email: 1,
                    phone: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    universityName: '$university.name',
                },
            },
            { $sort: { createdAt: -1 } },
        ];

        let pagination = null;

        if (page && limit) {
            const skip = (page - 1) * limit;

            collegePipeline.push({ $skip: Number(skip) });
            collegePipeline.push({ $limit: Number(limit) });

            pagination = {
                page: Number(page),
                limit: Number(limit),
            };
        }

        const result = await College.aggregate([
            { $match: matchFilter },
            {
                $facet: {
                    colleges: collegePipeline,
                    totalCount: [{ $count: 'count' }],
                    stats: [
                        {
                            $group: {
                                _id: null,
                                totalColleges: { $sum: 1 },
                                active: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'Active'] }, 1, 0],
                                    },
                                },
                                inactive: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'Inactive'] }, 1, 0],
                                    },
                                },
                            },
                        },
                    ],
                },
            },
        ]);

        const colleges = result[0].colleges.map((college) => ({
            ...college,
            students: 0,
            department: 0,
            spending: 0,
            revenue: 0,
        }));
        const totalCount = result[0].totalCount[0]?.count || 0;
        const stats = result[0].stats[0] || {
            totalColleges: 0,
            active: 0,
            inactive: 0,
        };

        const response = {
            success: true,
            data: colleges,
            stats: {
                totalColleges: stats.totalColleges,
                active: stats.active,
                inactive: stats.inactive,
                awatingAffiliation: 0, //stats.awatingAffiliation || 0,
                lowEnrollment: 0, //stats.lowEnrollment || 0,
            },
        };

        if (pagination) {
            response.pagination = {
                total: totalCount,
                page: pagination.page,
                limit: pagination.limit,
            };
        }

        return res.status(status.OK).json(response);
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getCollegeById = async (req, res) => {
    try {
        const college = await College.aggregate([
            {
                $match: {
                    _id: new mongoose.Types.ObjectId(req.params.id),
                    deletedAt: null,
                },
            },
            {
                $lookup: {
                    from: 'universities',
                    localField: 'universityId',
                    foreignField: '_id',
                    as: 'university',
                },
            },
            {
                $unwind: {
                    path: '$university',
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $project: {
                    name: 1,
                    universityId: 1,
                    country: 1,
                    state: 1,
                    city: 1,
                    pincode: 1,
                    address: 1,
                    contactName: 1,
                    email: 1,
                    phone: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    universityName: '$university.name',
                },
            },
        ]);

        if (!college.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'College not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            data: college[0],
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updateCollege = async (req, res) => {
    try {
        const updateData = { ...req.body };

        if (updateData.universityId) {
            const university = await University.findOne({
                _id: updateData.universityId,
                deletedAt: null,
            });

            if (!university) {
                return res.status(status.NotFound).json({
                    success: false,
                    message: 'University not found',
                });
            }
        }

        if (updateData.name && updateData.universityId) {
            const existingCollege = await College.findOne({
                _id: { $ne: req.params.id },
                name: updateData.name,
                universityId: updateData.universityId,
                deletedAt: null,
            });

            if (existingCollege) {
                return res.status(status.Conflict).json({
                    success: false,
                    message: 'College already exists in this university',
                });
            }
        }

        const college = await College.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, updateData, { returnDocument: 'after' });

        if (!college) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'College not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            message: 'College updated successfully',
            data: college,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.deleteCollege = async (req, res) => {
    try {
        const collegeId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(collegeId)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid college id',
            });
        }

        const college = await College.findOneAndDelete({ _id: collegeId });

        if (!college) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'College not found',
            });
        }

        const departments = await Department.find({ collegeId }).select('_id');
        const departmentIds = departments.map((department) => department._id);

        const deletedDepartments = await Department.deleteMany({ collegeId });

        let deletedBranchesCount = 0;

        if (departmentIds.length > 0) {
            const deletedBranches = await Branch.deleteMany({
                departmentId: { $in: departmentIds },
            });
            deletedBranchesCount = deletedBranches.deletedCount;
        }

        return res.status(status.OK).json({
            success: true,
            message: 'College and related departments and branches permanently deleted successfully',
            data: {
                departmentsDeleted: deletedDepartments.deletedCount,
                branchesDeleted: deletedBranchesCount,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
