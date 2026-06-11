const mongoose = require('mongoose');
const Branch = require('../models/branch.model');
const Department = require('../models/department.model');
const status = require('../utils/statusCodes');

exports.createBranch = async (req, res) => {
    try {
        const { name, departmentId, departmentIds, collegeIds, stream, duration, status: branchStatus } = req.body;
        const targetDepartmentIds = departmentIds && Array.isArray(departmentIds) && departmentIds.length > 0 ? departmentIds : (departmentId ? [departmentId] : []);

        if (targetDepartmentIds.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Department id(s) is required',
            });
        }

        const departments = await Department.find({ _id: { $in: targetDepartmentIds }, deletedAt: null }).populate('collegeId');
        if (departments.length !== targetDepartmentIds.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'One or more departments not found',
            });
        }

        if (!collegeIds || !Array.isArray(collegeIds) || collegeIds.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'College id(s) is required',
            });
        }

        let targetCollegeIds = [];
        let targetCollegeNames = [];

        const College = require('../models/college.model');
        const colleges = await College.find({ _id: { $in: collegeIds }, deletedAt: null });
        if (colleges.length === 0) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'One or more colleges not found',
            });
        }
        targetCollegeIds = colleges.map(c => c._id);
        targetCollegeNames = colleges.map(c => c.name);

        const nameRegex = new RegExp(`^${name.trim()}$`, 'i');

        let branch = await Branch.findOne({
            name: nameRegex,
            departmentId: { $in: targetDepartmentIds },
            deletedAt: null,
        });

        if (branch) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Branch already exists in one of the selected departments',
            });
        }

        branch = await Branch.create({
            name: name.trim(),
            departmentId: departments.map(d => d._id),
            departmentName: departments.map(d => Array.isArray(d.name) ? d.name[0] : d.name),
            collegeId: targetCollegeIds,
            collegeName: targetCollegeNames,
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
                    departmentId: '$department._id',
                    departmentName: '$department.name',
                    collegeId: '$college._id',
                    collegeName: '$college.name',
                    duration: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    stream: {
                        $cond: [{ $regexMatch: { input: '$name', regex: /^Bachelor/i } }, 'UG', 'PG'],
                    },
                    studentPresent: { $literal: 0 },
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

        const targetDepartmentIds = updateData.departmentIds && Array.isArray(updateData.departmentIds) && updateData.departmentIds.length > 0 
            ? updateData.departmentIds 
            : (updateData.departmentId ? [updateData.departmentId] : oldBranch.departmentId);

        const departments = await Department.find({ _id: { $in: targetDepartmentIds }, deletedAt: null }).populate('collegeId');
        if (departments.length !== targetDepartmentIds.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'One or more departments not found',
            });
        }

        if (!updateData.collegeIds || !Array.isArray(updateData.collegeIds) || updateData.collegeIds.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'College id(s) is required',
            });
        }

        let targetCollegeIds = [];
        let targetCollegeNames = [];

        const College = require('../models/college.model');
        const colleges = await College.find({ _id: { $in: updateData.collegeIds }, deletedAt: null });
        if (colleges.length === 0) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'One or more colleges not found',
            });
        }
        targetCollegeIds = colleges.map(c => c._id);
        targetCollegeNames = colleges.map(c => c.name);

        updateData.departmentId = departments.map(d => d._id);
        updateData.departmentName = departments.map(d => Array.isArray(d.name) ? d.name[0] : d.name);
        updateData.collegeId = targetCollegeIds;
        updateData.collegeName = targetCollegeNames;

        const finalName = updateData.name ? updateData.name.trim() : oldBranch.name;

        const existingBranch = await Branch.findOne({
            _id: { $ne: req.params.id },
            name: new RegExp(`^${finalName}$`, 'i'),
            departmentId: { $in: targetDepartmentIds },
            deletedAt: null,
        });

        if (existingBranch) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Branch already exists in one of the selected departments',
            });
        }

        const branch = await Branch.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, updateData, { returnDocument: 'after' });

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
        const branch = await Branch.findOneAndDelete({
            _id: req.params.id,
        });

        if (!branch) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Branch not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            message: 'Branch permanently deleted successfully',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
