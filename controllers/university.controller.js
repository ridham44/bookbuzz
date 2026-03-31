const University = require('../models/university.model');
const College = require('../models/college.model');
const Department = require('../models/department.model');
const Branch = require('../models/branch.model');
const status = require('../utils/statusCodes');

exports.createUniversity = async (req, res) => {
    try {
        const { name, country, state, city, pincode, status: uniStatus } = req.body;
        console.log(req.body);

        let existing = await University.findOne({ name, deletedAt: null });

        if (existing) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'University already exists',
            });
        }

        const university = await University.create({
            name,
            country,
            state,
            city,
            pincode,
            status: uniStatus,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'University created successfully',
            data: university,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getUniversities = async (req, res) => {
    try {
        const { search, dateFilter, status: statusFilter, page, limit } = req.query;

        let matchFilter = { deletedAt: null };

        if (search) {
            matchFilter.name = { $regex: search, $options: 'i' };
        }

        if (statusFilter) {
            const validStatus = ['Active', 'Inactive', 'Pending'];

            if (!validStatus.includes(statusFilter)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid status filter',
                });
            }

            matchFilter.status = statusFilter;
        }

        if (dateFilter) {
            const now = new Date();
            let fromDate;

            if (dateFilter === 'week') {
                fromDate = new Date(now.setDate(now.getDate() - 7));
            } else if (dateFilter === 'month') {
                fromDate = new Date(now.setMonth(now.getMonth() - 1));
            } else if (dateFilter === '6months') {
                fromDate = new Date(now.setMonth(now.getMonth() - 6));
            } else if (dateFilter === 'year') {
                fromDate = new Date(now.setFullYear(now.getFullYear() - 1));
            }

            if (fromDate) {
                matchFilter.createdAt = { $gte: fromDate };
            }
        }

        let paginationStages = [];
        let pagination = null;

        if (page && limit) {
            const skip = (page - 1) * limit;

            paginationStages = [{ $skip: Number(skip) }, { $limit: Number(limit) }];

            pagination = {
                page: Number(page),
                limit: Number(limit),
            };
        }

        const result = await University.aggregate([
            { $match: matchFilter },

            {
                $facet: {
                    universities: [
                        { $sort: { createdAt: -1 } },
                        ...paginationStages, // 👈 dynamic pagination
                    ],

                    totalCount: [{ $count: 'count' }],

                    statusStats: [
                        {
                            $group: {
                                _id: '$status',
                                count: { $sum: 1 },
                            },
                        },
                    ],
                },
            },
        ]);

        const universities = result[0].universities;
        const totalCount = result[0].totalCount[0]?.count || 0;
        const statsRaw = result[0].statusStats;

        const stats = {
            totalUniversities: totalCount,
            active: 0,
            inactive: 0,
            pending: 0,
        };

        statsRaw.forEach((item) => {
            if (item._id === 'Active') stats.active = item.count;
            if (item._id === 'Inactive') stats.inactive = item.count;
            if (item._id === 'Pending') stats.pending = item.count;
        });

        const response = {
            success: true,
            data: universities,
            stats,
        };

        if (pagination) {
            response.pagination = {
                total: totalCount,
                ...pagination,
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

exports.getUniversityById = async (req, res) => {
    try {
        const university = await University.findOne({
            _id: req.params.id,
            deletedAt: null,
        });

        if (!university) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'University not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            data: university,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
exports.updateUniversity = async (req, res) => {
    try {
        const university = await University.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, req.body, { new: true });

        if (!university) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'University not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            message: 'University updated successfully',
            data: university,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
exports.deleteUniversity = async (req, res) => {
    try {
        const universityId = req.params.id;
        const deletedAt = new Date();

        const university = await University.findOneAndUpdate(
            { _id: universityId, deletedAt: null },
            { $set: { deletedAt } },
            { new: true },
        );

        if (!university) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'University not found',
            });
        }

        const colleges = await College.find({
            universityId,
            deletedAt: null,
        }).select('_id');

        const collegeIds = colleges.map((college) => college._id);

        await College.updateMany({ universityId, deletedAt: null }, { $set: { deletedAt } });

        const departments = await Department.find({
            collegeId: { $in: collegeIds },
            deletedAt: null,
        }).select('_id');

        const departmentIds = departments.map((department) => department._id);

        await Department.updateMany({ collegeId: { $in: collegeIds }, deletedAt: null }, { $set: { deletedAt } });

        await Branch.updateMany({ departmentId: { $in: departmentIds }, deletedAt: null }, { $set: { deletedAt } });

        return res.status(status.OK).json({
            success: true,
            message: 'University deleted successfully with all related data',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
