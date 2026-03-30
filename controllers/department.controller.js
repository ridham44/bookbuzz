const mongoose = require('mongoose');
const Department = require('../models/department.model');
const College = require('../models/college.model');
const Branch = require('../models/branch.model');
const status = require('../utils/statusCodes');

exports.createDepartment = async (req, res) => {
    try {
        const { name, collegeId, category, facultyCount, studentEnrollment, status: departmentStatus } = req.body;

        const college = await College.findOne({
            _id: collegeId,
            deletedAt: null,
        });

        if (!college) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'College not found',
            });
        }

        let department = await Department.findOne({
            name,
            collegeId,
            deletedAt: null,
        });

        if (department) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Department already exists in this college',
            });
        }

        department = await Department.create({
            name,
            collegeId,
            collegeName: college.name,
            category,
            facultyCount,
            studentEnrollment,
            status: departmentStatus,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Department added successfully',
            data: department,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getDepartments = async (req, res) => {
    try {
        const { search, status: statusFilter, collegeId, page, limit } = req.query;

        let matchFilter = { deletedAt: null };

        if (search) {
            matchFilter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { collegeName: { $regex: search, $options: 'i' } },
                { category: { $regex: search, $options: 'i' } },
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

        if (collegeId) {
            if (!mongoose.Types.ObjectId.isValid(collegeId)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid college id',
                });
            }

            matchFilter.collegeId = new mongoose.Types.ObjectId(collegeId);
        }

        let departmentPipeline = [
            {
                $lookup: {
                    from: 'colleges',
                    localField: 'collegeId',
                    foreignField: '_id',
                    as: 'college',
                },
            },
            {
                $unwind: {
                    path: '$college',
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $project: {
                    name: 1,
                    collegeId: 1,
                    collegeName: 1,
                    category: 1,
                    facultyCount: 1,
                    studentEnrollment: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    collegeActualName: '$college.name',
                },
            },
            { $sort: { createdAt: -1 } },
        ];

        let pagination = null;

        if (page && limit) {
            const skip = (Number(page) - 1) * Number(limit);

            departmentPipeline.push({ $skip: skip });
            departmentPipeline.push({ $limit: Number(limit) });

            pagination = {
                page: Number(page),
                limit: Number(limit),
            };
        }

        const result = await Department.aggregate([
            { $match: matchFilter },
            {
                $facet: {
                    departments: departmentPipeline,
                    totalCount: [{ $count: 'count' }],
                    stats: [
                        {
                            $group: {
                                _id: null,
                                totalDepartments: { $sum: 1 },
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
                                linkedCollegeIds: {
                                    $addToSet: '$collegeId',
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                totalDepartments: 1,
                                active: 1,
                                inactive: 1,
                                clgLinked: {
                                    $size: {
                                        $filter: {
                                            input: '$linkedCollegeIds',
                                            as: 'collegeId',
                                            cond: { $ne: ['$$collegeId', null] },
                                        },
                                    },
                                },
                            },
                        },
                    ],
                },
            },
        ]);

        const departments = result[0].departments;
        const totalCount = result[0].totalCount[0]?.count || 0;
        const stats = result[0].stats[0] || {
            totalDepartments: 0,
            active: 0,
            inactive: 0,
            clgLinked: 0,
        };

        const response = {
            success: true,
            data: departments,
            stats: {
                totalDepartments: stats.totalDepartments,
                active: stats.active,
                inactive: stats.inactive,
                clgLinked: stats.clgLinked,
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

exports.getDepartmentById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid department id',
            });
        }

        const department = await Department.aggregate([
            {
                $match: {
                    _id: new mongoose.Types.ObjectId(req.params.id),
                    deletedAt: null,
                },
            },
            {
                $lookup: {
                    from: 'colleges',
                    localField: 'collegeId',
                    foreignField: '_id',
                    as: 'college',
                },
            },
            {
                $unwind: {
                    path: '$college',
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $project: {
                    name: 1,
                    collegeId: 1,
                    collegeName: 1,
                    category: 1,
                    facultyCount: 1,
                    studentEnrollment: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    collegeActualName: '$college.name',
                },
            },
        ]);

        if (!department.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Department not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            data: department[0],
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updateDepartment = async (req, res) => {
    try {
        const oldDepartment = await Department.findOne({
            _id: req.params.id,
            deletedAt: null,
        });

        if (!oldDepartment) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Department not found',
            });
        }

        const updateData = { ...req.body };

        let finalCollegeId = oldDepartment.collegeId;
        let finalCollegeName = oldDepartment.collegeName;

        if (updateData.collegeId) {
            const college = await College.findOne({
                _id: updateData.collegeId,
                deletedAt: null,
            });

            if (!college) {
                return res.status(status.NotFound).json({
                    success: false,
                    message: 'College not found',
                });
            }

            finalCollegeId = updateData.collegeId;
            finalCollegeName = college.name;
            updateData.collegeName = college.name;
        }

        const finalName = updateData.name || oldDepartment.name;

        const existingDepartment = await Department.findOne({
            _id: { $ne: req.params.id },
            name: finalName,
            collegeId: finalCollegeId,
            deletedAt: null,
        });

        if (existingDepartment) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Department already exists in this college',
            });
        }

        if (!updateData.collegeName) {
            updateData.collegeName = finalCollegeName;
        }

        const department = await Department.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, updateData, { new: true });

        return res.status(status.OK).json({
            success: true,
            message: 'Department updated successfully',
            data: department,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.deleteDepartment = async (req, res) => {
    try {
        const department = await Department.findOneAndUpdate(
            { _id: req.params.id, deletedAt: null },
            { $set: { deletedAt: new Date() } },
            { new: true },
        );

        if (!department) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Department not found',
            });
        }

        await Branch.updateMany({ departmentId: req.params.id, deletedAt: null }, { $set: { deletedAt: new Date() } });

        return res.status(status.OK).json({
            success: true,
            message: 'Department and related branches deleted successfully',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
