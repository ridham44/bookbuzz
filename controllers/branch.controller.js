const mongoose = require('mongoose');
const Branch = require('../models/branch.model');
const Department = require('../models/department.model');
const status = require('../utils/statusCodes');

exports.createBranch = async (req, res) => {
    try {
        const { name, departmentId, stream, duration, status: branchStatus } = req.body;

        const department = await Department.findOne({
            _id: departmentId,
            deletedAt: null,
        });

        if (!department) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Department not found',
            });
        }

        let branch = await Branch.findOne({
            name,
            departmentId,
            deletedAt: null,
        });

        if (branch) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Branch already exists in this department',
            });
        }

        branch = await Branch.create({
            name,
            departmentId,
            departmentName: department.name,
            stream,
            duration,
            status: branchStatus,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Branch added successfully',
            data: branch,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getBranches = async (req, res) => {
    try {
        const { search, status: statusFilter, stream, departmentId, page, limit } = req.query;

        let matchFilter = { deletedAt: null };

        if (search) {
            matchFilter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { departmentName: { $regex: search, $options: 'i' } },
                {
                    $expr: {
                        $regexMatch: {
                            input: {
                                $cond: [{ $regexMatch: { input: '$name', regex: /^Bachelor/i } }, 'UG', 'PG'],
                            },
                            regex: search,
                            options: 'i',
                        },
                    },
                },
            ];
        }

        if (statusFilter) {
            if (!['Active', 'Inactive'].includes(statusFilter)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid status filter',
                });
            }

            matchFilter.status = statusFilter;
        }

        if (stream) {
            if (!['UG', 'PG'].includes(stream)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid stream filter',
                });
            }

            if (stream === 'UG') {
                matchFilter.name = { $regex: /^Bachelor/i };
            } else {
                matchFilter.name = { $not: /^Bachelor/i };
            }
        }

        if (departmentId) {
            if (!mongoose.Types.ObjectId.isValid(departmentId)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid department id',
                });
            }

            matchFilter.departmentId = new mongoose.Types.ObjectId(departmentId);
        }

        let branchPipeline = [
            {
                $lookup: {
                    from: 'departments',
                    localField: 'departmentId',
                    foreignField: '_id',
                    as: 'department',
                },
            },
            {
                $unwind: {
                    path: '$department',
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $project: {
                    name: 1,
                    departmentId: 1,
                    departmentName: 1,
                    duration: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    departmentActualName: '$department.name',
                    stream: {
                        $cond: [{ $regexMatch: { input: '$name', regex: /^Bachelor/i } }, 'UG', 'PG'],
                    },
                },
            },
            { $sort: { createdAt: -1 } },
        ];

        let pagination = null;

        if (page && limit) {
            const skip = (Number(page) - 1) * Number(limit);

            branchPipeline.push({ $skip: skip });
            branchPipeline.push({ $limit: Number(limit) });

            pagination = {
                page: Number(page),
                limit: Number(limit),
            };
        }

        const result = await Branch.aggregate([
            { $match: matchFilter },
            {
                $facet: {
                    branches: branchPipeline,
                    totalCount: [{ $count: 'count' }],
                    stats: [
                        {
                            $group: {
                                _id: null,
                                totalBranches: { $sum: 1 },
                                activeBranches: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'Active'] }, 1, 0],
                                    },
                                },
                                ugStreams: {
                                    $sum: {
                                        $cond: [{ $regexMatch: { input: '$name', regex: /^Bachelor/i } }, 1, 0],
                                    },
                                },
                                pgStreams: {
                                    $sum: {
                                        $cond: [{ $not: [{ $regexMatch: { input: '$name', regex: /^Bachelor/i } }] }, 1, 0],
                                    },
                                },
                            },
                        },
                    ],
                },
            },
        ]);

        const branches = result[0].branches;
        const totalCount = result[0].totalCount[0]?.count || 0;
        const stats = result[0].stats[0] || {
            totalBranches: 0,
            activeBranches: 0,
            ugStreams: 0,
            pgStreams: 0,
        };

        const response = {
            success: true,
            data: branches,
            stats: {
                totalBranches: stats.totalBranches,
                activeBranches: stats.activeBranches,
                ugStreams: stats.ugStreams,
                pgStreams: stats.pgStreams,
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

exports.getBranchById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Invalid branch id',
            });
        }

        const branch = await Branch.aggregate([
            {
                $match: {
                    _id: new mongoose.Types.ObjectId(req.params.id),
                    deletedAt: null,
                },
            },
            {
                $lookup: {
                    from: 'departments',
                    localField: 'departmentId',
                    foreignField: '_id',
                    as: 'department',
                },
            },
            {
                $unwind: {
                    path: '$department',
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $project: {
                    name: 1,
                    departmentId: 1,
                    departmentName: 1,
                    stream: 1,
                    duration: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    departmentActualName: '$department.name',
                },
            },
        ]);

        if (!branch.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Branch not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            data: branch[0],
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updateBranch = async (req, res) => {
    try {
        const oldBranch = await Branch.findOne({
            _id: req.params.id,
            deletedAt: null,
        });

        if (!oldBranch) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Branch not found',
            });
        }

        const updateData = { ...req.body };

        let finalDepartmentId = oldBranch.departmentId;
        let finalDepartmentName = oldBranch.departmentName;

        if (updateData.departmentId) {
            const department = await Department.findOne({
                _id: updateData.departmentId,
                deletedAt: null,
            });

            if (!department) {
                return res.status(status.NotFound).json({
                    success: false,
                    message: 'Department not found',
                });
            }

            finalDepartmentId = updateData.departmentId;
            finalDepartmentName = department.name;
            updateData.departmentName = department.name;
        }

        const finalName = updateData.name || oldBranch.name;

        const existingBranch = await Branch.findOne({
            _id: { $ne: req.params.id },
            name: finalName,
            departmentId: finalDepartmentId,
            deletedAt: null,
        });

        if (existingBranch) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Branch already exists in this department',
            });
        }

        if (!updateData.departmentName) {
            updateData.departmentName = finalDepartmentName;
        }

        const branch = await Branch.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, updateData, { new: true });

        return res.status(status.OK).json({
            success: true,
            message: 'Branch updated successfully',
            data: branch,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.deleteBranch = async (req, res) => {
    try {
        const branch = await Branch.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, { deletedAt: new Date() }, { new: true });

        if (!branch) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Branch not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            message: 'Branch deleted successfully',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
