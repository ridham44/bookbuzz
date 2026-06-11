const mongoose = require('mongoose');
const Department = require('../models/department.model');
const College = require('../models/college.model');
const Branch = require('../models/branch.model');
const status = require('../utils/statusCodes');

exports.createDepartment = async (req, res) => {
    try {
        const { name, collegeId, collegeIds, status: departmentStatus } = req.body;
        const targetCollegeIds = collegeIds && Array.isArray(collegeIds) && collegeIds.length > 0 ? collegeIds : (collegeId ? [collegeId] : []);

        if (targetCollegeIds.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'College id(s) is required',
            });
        }

        const colleges = await College.find({ _id: { $in: targetCollegeIds }, deletedAt: null });
        if (colleges.length !== targetCollegeIds.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'One or more colleges not found',
            });
        }

        const nameRegex = new RegExp(`^${name.trim()}$`, 'i');

        let department = await Department.findOne({
            name: nameRegex,
            collegeId: { $in: targetCollegeIds },
            deletedAt: null,
        });

        if (department) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Department already exists in one of the selected colleges',
            });
        }

        department = await Department.create({
            name: name.trim(),
            collegeId: colleges.map(c => c._id),
            collegeName: colleges.map(c => c.name),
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
            matchFilter.$or = [{ name: { $regex: search, $options: 'i' } }, { collegeName: { $regex: search, $options: 'i' } }];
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
                $project: {
                    name: 1,
                    collegeId: '$college._id',
                    collegeName: '$college.name',
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,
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

        const targetCollegeIds = updateData.collegeIds && Array.isArray(updateData.collegeIds) && updateData.collegeIds.length > 0 
            ? updateData.collegeIds 
            : (updateData.collegeId ? [updateData.collegeId] : oldDepartment.collegeId);

        const colleges = await College.find({ _id: { $in: targetCollegeIds }, deletedAt: null });
        if (colleges.length !== targetCollegeIds.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'One or more colleges not found',
            });
        }

        updateData.collegeId = colleges.map(c => c._id);
        updateData.collegeName = colleges.map(c => c.name);

        const finalName = updateData.name ? updateData.name.trim() : oldDepartment.name;

        const existingDepartment = await Department.findOne({
            _id: { $ne: req.params.id },
            name: new RegExp(`^${finalName}$`, 'i'),
            collegeId: { $in: targetCollegeIds },
            deletedAt: null,
        });

        if (existingDepartment) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Department already exists in one of the selected colleges',
            });
        }

        const department = await Department.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, updateData, { returnDocument: 'after' });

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
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid department id',
            });
        }

        const department = await Department.findOneAndDelete({
            _id: id,
        });

        if (!department) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Department not found',
            });
        }

        const deletedBranches = await Branch.deleteMany({
            departmentId: id,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Department and related branches permanently deleted',
            data: {
                branchesDeleted: deletedBranches.deletedCount,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
