const mongoose = require('mongoose');
const Book = require('../models/book.model');
const StudentBookBundle = require('../models/studentBookBundle.model');
const University = require('../models/university.model');
const College = require('../models/college.model');
const Department = require('../models/department.model');
const Branch = require('../models/branch.model');
const status = require('../utils/statusCodes');
const fs = require('fs');
const path = require('path');
const uploadToImagekit = require('../utils/uploadToImagekit');
const { getBookImageUrl, getImagekitUrl } = require('../utils/imageUrl');

const sanitizeData = (obj) => {
    if (obj && typeof obj === 'object') {
        for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                if (obj[key] === 'null') {
                    obj[key] = null;
                } else if (obj[key] === 'undefined') {
                    obj[key] = undefined;
                } else if (typeof obj[key] === 'object') {
                    sanitizeData(obj[key]);
                }
            }
        }
    }
};

const formatAdminBundle = (bundle) => ({
    _id: bundle._id,
    title: bundle.title,
    bundleType: bundle.bundleType,
    bundleImage: getImagekitUrl(bundle.bundleImage),
    bundleOriginalPrice: bundle.bundleOriginalPrice,
    bundleSellingPrice: bundle.bundleSellingPrice,
    totalBooks: Array.isArray(bundle.bookIds) ? bundle.bookIds.length : 0,
    bookIds: Array.isArray(bundle.bookIds) ? bundle.bookIds : [],
    academicDistribution: bundle.academicDistribution || [],
    userBookStatus: bundle.userBookStatus,
    adminStatus: bundle.adminStatus,
    createdByAdminName: bundle.createdByAdminName,
    createdAt: bundle.createdAt,
    updatedAt: bundle.updatedAt,
});

const formatBundleWithAcademic = async (bundle) => {
    const base = formatAdminBundle(bundle);

    const academic = Array.isArray(bundle.academicDistribution) ? bundle.academicDistribution : [];
    if (!academic.length) {
        base.academicDistribution = [];
        return base;
    }

    const branchIds = [...new Set(academic.map((d) => String(d.branchId)).filter(Boolean))];
    const branches = await Branch.find({ _id: { $in: branchIds }, deletedAt: null });
    const departmentIds = [...new Set(branches.flatMap((b) => b.departmentId).map(String).filter(Boolean))];
    const departments = await Department.find({ _id: { $in: departmentIds }, deletedAt: null });
    const collegeIds = [...new Set(departments.flatMap((d) => d.collegeId).map(String).filter(Boolean))];
    const colleges = await College.find({ _id: { $in: collegeIds }, deletedAt: null });
    const universityIds = [...new Set(colleges.map((c) => String(c.universityId)).filter(Boolean))];
    const universities = await University.find({ _id: { $in: universityIds }, deletedAt: null });

    const branchMap = new Map(branches.map((b) => [String(b._id), b]));
    const deptMap = new Map(departments.map((d) => [String(d._id), d]));
    const collegeMap = new Map(colleges.map((c) => [String(c._id), c]));
    const uniMap = new Map(universities.map((u) => [String(u._id), u]));

    base.academicDistribution = academic.map((dist) => {
        const branch = branchMap.get(String(dist.branchId)) || {};
        const dId = Array.isArray(branch.departmentId) ? branch.departmentId[0] : branch.departmentId;
        const department = deptMap.get(String(dId)) || {};
        const cId = Array.isArray(department.collegeId) ? department.collegeId[0] : department.collegeId;
        const college = collegeMap.get(String(cId)) || {};
        const university = uniMap.get(String(college.universityId)) || {};

        return {
            branchId: dist.branchId,
            branchName: branch.name || null,
            departmentId: department._id || null,
            departmentName: Array.isArray(department.name) ? department.name[0] : (department.name || null),
            collegeId: college._id || null,
            collegeName: college.name || null,
            universityId: university._id || null,
            universityName: university.name || null,
            semesters: Array.isArray(dist.semesters) ? dist.semesters : [],
        };
    });

    return base;
};

exports.createBook = async (req, res) => {
    try {
        sanitizeData(req.body);
        const { title, author, publisherId, publisherName, isbn, bookType, language, edition, originalPrice, sellingPrice, stock } =
            req.body;

        let academicDistribution = req.body.academicDistribution;

        if (isbn) {
            const existing = await Book.findOne({ isbn, deletedAt: null });
            if (existing) {
                return res.status(status.Conflict).json({
                    success: false,
                    message: 'Book with this ISBN already exists',
                });
            }
        }

        if (academicDistribution && typeof academicDistribution === 'string') {
            academicDistribution = JSON.parse(academicDistribution);
        }

        const processedDistribution = [];
        const branchSet = new Set();

        if (academicDistribution && Array.isArray(academicDistribution)) {
            for (const item of academicDistribution) {
                const key = (item.collegeId || 'any') + '_' + item.branchId;
                if (branchSet.has(key)) {
                    return res.status(status.BadRequest).json({
                        success: false,
                        message: 'Duplicate branchId in academicDistribution for same college',
                    });
                }
                branchSet.add(key);

                const branch = await Branch.findById(item.branchId);

                if (!branch) {
                    return res.status(status.BadRequest).json({
                        success: false,
                        message: 'Invalid branchId',
                    });
                }

                if (item.semesters && item.semesters.length > 0) {
                    const invalidSem = item.semesters.some((sem) => sem > branch.duration || sem < 1);

                    if (invalidSem) {
                        return res.status(status.BadRequest).json({
                            success: false,
                            message: `Semester exceeds branch duration (${branch.duration})`,
                        });
                    }
                }

                let collegeName = undefined;
                if (item.collegeId) {
                    const College = require('../models/college.model');
                    const college = await College.findById(item.collegeId);
                    if (college) collegeName = college.name;
                }

                processedDistribution.push({
                    collegeId: item.collegeId,
                    collegeName: collegeName,
                    branchId: branch._id,
                    branchName: branch.name,
                    semesters: item.semesters || [],
                });
            }
        }

        let coverImage = null;

        if (req.file) {
            imageData = await uploadToImagekit(req.file, '/books');
        }

        const book = await Book.create({
            title,
            author,
            publisherId,
            publisherName,
            isbn,
            bookType,
            language,
            edition,
            originalPrice,
            sellingPrice,
            stock,
            coverImage: imageData ? imageData.filePath : null,
            academicDistribution: processedDistribution,
        });

        return res.status(status.CREATED).json({
            success: true,
            message: 'Book created successfully',
            data: {
                ...book.toObject(),
                //coverImage: imageData ? imageData.url : null,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getBooks = async (req, res) => {
    try {
        const {
            search,
            status: statusFilter,
            bookType,
            minPrice,
            maxPrice,
            page,
            limit,
            itemType,
            universityId,
            collegeId,
            departmentId,
            branchId,
            semester,
        } = req.query;

        let filter = { deletedAt: null };

        if (statusFilter) {
            filter.status = statusFilter;
        }

        if (bookType) {
            filter.bookType = bookType;
        }

        if (minPrice || maxPrice) {
            filter.sellingPrice = {};
            if (minPrice) filter.sellingPrice.$gte = Number(minPrice);
            if (maxPrice) filter.sellingPrice.$lte = Number(maxPrice);
        }

        const academicFilterStages = [];

        if (universityId) {
            if (!mongoose.Types.ObjectId.isValid(universityId)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid universityId',
                });
            }

            academicFilterStages.push({
                $match: {
                    'universityDetails._id': new mongoose.Types.ObjectId(universityId),
                },
            });
        }

        if (collegeId) {
            if (!mongoose.Types.ObjectId.isValid(collegeId)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid collegeId',
                });
            }

            academicFilterStages.push({
                $match: {
                    'collegeDetails._id': new mongoose.Types.ObjectId(collegeId),
                },
            });
        }

        if (departmentId) {
            if (!mongoose.Types.ObjectId.isValid(departmentId)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid departmentId',
                });
            }

            academicFilterStages.push({
                $match: {
                    'departmentDetails._id': new mongoose.Types.ObjectId(departmentId),
                },
            });
        }

        if (branchId) {
            if (!mongoose.Types.ObjectId.isValid(branchId)) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'Invalid branchId',
                });
            }

            academicFilterStages.push({
                $match: {
                    'branchDetails._id': new mongoose.Types.ObjectId(branchId),
                },
            });
        }

        if (semester !== undefined && semester !== null && semester !== '') {
            if (Number.isNaN(Number(semester)) || Number(semester) < 1) {
                return res.status(status.BadRequest).json({
                    success: false,
                    message: 'semester must be a valid positive number',
                });
            }

            academicFilterStages.push({
                $match: {
                    academicDistribution: {
                        $elemMatch: {
                            semesters: Number(semester),
                        },
                    },
                },
            });
        }

        const hasPagination = page && limit;
        const skip = hasPagination ? (Number(page) - 1) * Number(limit) : 0;

        // Resolve branch ids for bundle filtering when academic filters are provided
        let resolvedBranchIds = null;
        if (universityId || collegeId || departmentId || branchId) {
            let allowedDepartmentIds = null;

            if (collegeId || universityId) {
                let collegeIds = [];

                if (collegeId) {
                    collegeIds = [collegeId];
                } else {
                    const colleges = await College.find({ universityId, deletedAt: null }).select('_id');
                    collegeIds = colleges.map((college) => college._id);
                }

                if (!collegeIds.length) {
                    // no matching colleges -> no bundles or books
                    if (itemType === 'bundle') {
                        return res.status(status.OK).json({ success: true, data: [], bundles: [], pagination: null, meta: { totalBundles: 0 } });
                    }

                    return res.status(status.OK).json({ success: true, data: [], bundles: [], pagination: null, meta: { totalBooks: 0, totalBundles: 0, totalItems: 0 } });
                }

                const departments = await Department.find({ collegeId: { $in: collegeIds }, deletedAt: null }).select('_id');
                allowedDepartmentIds = departments.map((department) => String(department._id));

                if (!allowedDepartmentIds.length) {
                    if (itemType === 'bundle') {
                        return res.status(status.OK).json({ success: true, data: [], bundles: [], pagination: null, meta: { totalBundles: 0 } });
                    }

                    return res.status(status.OK).json({ success: true, data: [], bundles: [], pagination: null, meta: { totalBooks: 0, totalBundles: 0, totalItems: 0 } });
                }
            }

            if (departmentId) {
                if (allowedDepartmentIds) {
                    if (!allowedDepartmentIds.includes(String(departmentId))) {
                        if (itemType === 'bundle') {
                            return res.status(status.OK).json({ success: true, data: [], bundles: [], pagination: null, meta: { totalBundles: 0 } });
                        }

                        return res.status(status.OK).json({ success: true, data: [], bundles: [], pagination: null, meta: { totalBooks: 0, totalBundles: 0, totalItems: 0 } });
                    }
                    allowedDepartmentIds = [String(departmentId)];
                } else {
                    allowedDepartmentIds = [String(departmentId)];
                }
            }

            const branchFilter = { deletedAt: null };
            if (branchId) branchFilter._id = branchId;
            if (allowedDepartmentIds) branchFilter.departmentId = { $in: allowedDepartmentIds };

            const branches = await Branch.find(branchFilter).select('_id');
            resolvedBranchIds = branches.map((branch) => String(branch._id));

            if (!resolvedBranchIds.length) {
                if (itemType === 'bundle') {
                    return res.status(status.OK).json({ success: true, data: [], bundles: [], pagination: null, meta: { totalBundles: 0 } });
                }

                return res.status(status.OK).json({ success: true, data: [], bundles: [], pagination: null, meta: { totalBooks: 0, totalBundles: 0, totalItems: 0 } });
            }
        }

        const pipeline = [
            { $match: filter },

            {
                $lookup: {
                    from: 'branches',
                    localField: 'academicDistribution.branchId',
                    foreignField: '_id',
                    as: 'branchDetails',
                },
            },
            {
                $lookup: {
                    from: 'departments',
                    localField: 'branchDetails.departmentId',
                    foreignField: '_id',
                    as: 'departmentDetails',
                },
            },
            {
                $lookup: {
                    from: 'colleges',
                    localField: 'departmentDetails.collegeId',
                    foreignField: '_id',
                    as: 'collegeDetails',
                },
            },
            {
                $lookup: {
                    from: 'universities',
                    localField: 'collegeDetails.universityId',
                    foreignField: '_id',
                    as: 'universityDetails',
                },
            },
            ...academicFilterStages,
        ];

        if (search) {
            pipeline.push({
                $match: {
                    $or: [
                        { title: { $regex: search, $options: 'i' } },
                        { author: { $regex: search, $options: 'i' } },
                        { publisherName: { $regex: search, $options: 'i' } },
                        { isbn: { $regex: search, $options: 'i' } },
                        { 'branchDetails.name': { $regex: search, $options: 'i' } },
                        { 'departmentDetails.name': { $regex: search, $options: 'i' } },
                        { 'collegeDetails.name': { $regex: search, $options: 'i' } },
                        { 'universityDetails.name': { $regex: search, $options: 'i' } },
                    ],
                },
            });
        }

        const result = await Book.aggregate([
            ...pipeline,
            {
                $facet: {
                    data: [
                        {
                            $addFields: {
                                academicDistribution: {
                                    $map: {
                                        input: '$academicDistribution',
                                        as: 'dist',
                                        in: {
                                            branchId: '$$dist.branchId',
                                            branchName: {
                                                $let: {
                                                    vars: {
                                                        branch: {
                                                            $arrayElemAt: [
                                                                {
                                                                    $filter: {
                                                                        input: '$branchDetails',
                                                                        as: 'b',
                                                                        cond: { $eq: ['$$b._id', '$$dist.branchId'] },
                                                                    },
                                                                },
                                                                0,
                                                            ],
                                                        },
                                                    },
                                                    in: '$$branch.name',
                                                },
                                            },
                                            departmentId: {
                                                $let: {
                                                    vars: {
                                                        branch: {
                                                            $arrayElemAt: [
                                                                {
                                                                    $filter: {
                                                                        input: '$branchDetails',
                                                                        as: 'b',
                                                                        cond: { $eq: ['$$b._id', '$$dist.branchId'] },
                                                                    },
                                                                },
                                                                0,
                                                            ],
                                                        },
                                                    },
                                                    in: '$$branch.departmentId',
                                                },
                                            },
                                            departmentName: {
                                                $let: {
                                                    vars: {
                                                        branch: {
                                                            $arrayElemAt: [
                                                                {
                                                                    $filter: {
                                                                        input: '$branchDetails',
                                                                        as: 'b',
                                                                        cond: { $eq: ['$$b._id', '$$dist.branchId'] },
                                                                    },
                                                                },
                                                                0,
                                                            ],
                                                        },
                                                    },
                                                    in: {
                                                        $let: {
                                                            vars: {
                                                                department: {
                                                                    $arrayElemAt: [
                                                                        {
                                                                            $filter: {
                                                                                input: '$departmentDetails',
                                                                                as: 'd',
                                                                                cond: { $in: ['$$d._id', { $cond: { if: { $isArray: '$$branch.departmentId' }, then: '$$branch.departmentId', else: ['$$branch.departmentId'] } }] },
                                                                            },
                                                                        },
                                                                        0,
                                                                    ],
                                                                },
                                                            },
                                                            in: '$$department.name',
                                                        },
                                                    },
                                                },
                                            },
                                            collegeId: {
                                                $let: {
                                                    vars: {
                                                        branch: {
                                                            $arrayElemAt: [
                                                                {
                                                                    $filter: {
                                                                        input: '$branchDetails',
                                                                        as: 'b',
                                                                        cond: { $eq: ['$$b._id', '$$dist.branchId'] },
                                                                    },
                                                                },
                                                                0,
                                                            ],
                                                        },
                                                    },
                                                    in: {
                                                        $let: {
                                                            vars: {
                                                                department: {
                                                                    $arrayElemAt: [
                                                                        {
                                                                            $filter: {
                                                                                input: '$departmentDetails',
                                                                                as: 'd',
                                                                                cond: { $in: ['$$d._id', { $cond: { if: { $isArray: '$$branch.departmentId' }, then: '$$branch.departmentId', else: ['$$branch.departmentId'] } }] },
                                                                            },
                                                                        },
                                                                        0,
                                                                    ],
                                                                },
                                                            },
                                                            in: '$$department.collegeId',
                                                        },
                                                    },
                                                },
                                            },
                                            collegeName: {
                                                $let: {
                                                    vars: {
                                                        branch: {
                                                            $arrayElemAt: [
                                                                {
                                                                    $filter: {
                                                                        input: '$branchDetails',
                                                                        as: 'b',
                                                                        cond: { $eq: ['$$b._id', '$$dist.branchId'] },
                                                                    },
                                                                },
                                                                0,
                                                            ],
                                                        },
                                                    },
                                                    in: {
                                                        $let: {
                                                            vars: {
                                                                department: {
                                                                    $arrayElemAt: [
                                                                        {
                                                                            $filter: {
                                                                                input: '$departmentDetails',
                                                                                as: 'd',
                                                                                cond: { $in: ['$$d._id', { $cond: { if: { $isArray: '$$branch.departmentId' }, then: '$$branch.departmentId', else: ['$$branch.departmentId'] } }] },
                                                                            },
                                                                        },
                                                                        0,
                                                                    ],
                                                                },
                                                            },
                                                            in: {
                                                                $let: {
                                                                    vars: {
                                                                        college: {
                                                                            $arrayElemAt: [
                                                                                {
                                                                                    $filter: {
                                                                                        input: '$collegeDetails',
                                                                                        as: 'c',
                                                                                        cond: { $in: ['$$c._id', { $cond: { if: { $isArray: '$$department.collegeId' }, then: '$$department.collegeId', else: ['$$department.collegeId'] } }] },
                                                                                    },
                                                                                },
                                                                                0,
                                                                            ],
                                                                        },
                                                                    },
                                                                    in: '$$college.name',
                                                                },
                                                            },
                                                        },
                                                    },
                                                },
                                            },
                                            universityId: {
                                                $let: {
                                                    vars: {
                                                        branch: {
                                                            $arrayElemAt: [
                                                                {
                                                                    $filter: {
                                                                        input: '$branchDetails',
                                                                        as: 'b',
                                                                        cond: { $eq: ['$$b._id', '$$dist.branchId'] },
                                                                    },
                                                                },
                                                                0,
                                                            ],
                                                        },
                                                    },
                                                    in: {
                                                        $let: {
                                                            vars: {
                                                                department: {
                                                                    $arrayElemAt: [
                                                                        {
                                                                            $filter: {
                                                                                input: '$departmentDetails',
                                                                                as: 'd',
                                                                                cond: { $in: ['$$d._id', { $cond: { if: { $isArray: '$$branch.departmentId' }, then: '$$branch.departmentId', else: ['$$branch.departmentId'] } }] },
                                                                            },
                                                                        },
                                                                        0,
                                                                    ],
                                                                },
                                                            },
                                                            in: {
                                                                $let: {
                                                                    vars: {
                                                                        college: {
                                                                            $arrayElemAt: [
                                                                                {
                                                                                    $filter: {
                                                                                        input: '$collegeDetails',
                                                                                        as: 'c',
                                                                                        cond: { $in: ['$$c._id', { $cond: { if: { $isArray: '$$department.collegeId' }, then: '$$department.collegeId', else: ['$$department.collegeId'] } }] },
                                                                                    },
                                                                                },
                                                                                0,
                                                                            ],
                                                                        },
                                                                    },
                                                                    in: '$$college.universityId',
                                                                },
                                                            },
                                                        },
                                                    },
                                                },
                                            },
                                            universityName: {
                                                $let: {
                                                    vars: {
                                                        branch: {
                                                            $arrayElemAt: [
                                                                {
                                                                    $filter: {
                                                                        input: '$branchDetails',
                                                                        as: 'b',
                                                                        cond: { $eq: ['$$b._id', '$$dist.branchId'] },
                                                                    },
                                                                },
                                                                0,
                                                            ],
                                                        },
                                                    },
                                                    in: {
                                                        $let: {
                                                            vars: {
                                                                department: {
                                                                    $arrayElemAt: [
                                                                        {
                                                                            $filter: {
                                                                                input: '$departmentDetails',
                                                                                as: 'd',
                                                                                cond: { $in: ['$$d._id', { $cond: { if: { $isArray: '$$branch.departmentId' }, then: '$$branch.departmentId', else: ['$$branch.departmentId'] } }] },
                                                                            },
                                                                        },
                                                                        0,
                                                                    ],
                                                                },
                                                            },
                                                            in: {
                                                                $let: {
                                                                    vars: {
                                                                        college: {
                                                                            $arrayElemAt: [
                                                                                {
                                                                                    $filter: {
                                                                                        input: '$collegeDetails',
                                                                                        as: 'c',
                                                                                        cond: { $in: ['$$c._id', { $cond: { if: { $isArray: '$$department.collegeId' }, then: '$$department.collegeId', else: ['$$department.collegeId'] } }] },
                                                                                    },
                                                                                },
                                                                                0,
                                                                            ],
                                                                        },
                                                                    },
                                                                    in: {
                                                                        $let: {
                                                                            vars: {
                                                                                university: {
                                                                                    $arrayElemAt: [
                                                                                        {
                                                                                            $filter: {
                                                                                                input: '$universityDetails',
                                                                                                as: 'u',
                                                                                                cond: {
                                                                                                    $eq: [
                                                                                                        '$$u._id',
                                                                                                        '$$college.universityId',
                                                                                                    ],
                                                                                                },
                                                                                            },
                                                                                        },
                                                                                        0,
                                                                                    ],
                                                                                },
                                                                            },
                                                                            in: '$$university.name',
                                                                        },
                                                                    },
                                                                },
                                                            },
                                                        },
                                                    },
                                                },
                                            },
                                            semesters: '$$dist.semesters',
                                        },
                                    },
                                },
                            },
                        },
                        {
                            $project: {
                                title: 1,
                                author: 1,
                                publisherId: 1,
                                publisherName: 1,
                                isbn: 1,
                                bookType: 1,
                                language: 1,
                                edition: 1,
                                originalPrice: 1,
                                sellingPrice: 1,
                                stock: 1,
                                coverImage: 1,
                                status: 1,
                                deletedAt: 1,
                                createdAt: 1,
                                updatedAt: 1,
                                academicDistribution: 1,
                            },
                        },
                        { $sort: { createdAt: -1 } },
                        ...(hasPagination ? [{ $skip: skip }, { $limit: Number(limit) }] : []),
                    ],

                    totalCount: [{ $count: 'count' }],

                    meta: [
                        {
                            $group: {
                                _id: null,
                                totalTitles: { $sum: 1 },
                                activeLists: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'Active'] }, 1, 0],
                                    },
                                },
                                lowStock: {
                                    $sum: {
                                        $cond: [
                                            {
                                                $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', 5] }],
                                            },
                                            1,
                                            0,
                                        ],
                                    },
                                },
                                outOfStock: {
                                    $sum: {
                                        $cond: [{ $eq: ['$stock', 0] }, 1, 0],
                                    },
                                },
                            },
                        },
                    ],
                },
            },
        ]);

        const books = result[0].data;
        const total = result[0].totalCount[0]?.count || 0;
        const meta = result[0].meta[0] || {
            totalTitles: 0,
            activeLists: 0,
            lowStock: 0,
            outOfStock: 0,
        };
        const updatedBooks = books.map((book) => ({
            ...book,
            coverImage: getBookImageUrl(book.coverImage),
        }));
        // If caller requested only books, return now
        if (itemType === 'book') {
            return res.status(status.OK).json({
                success: true,
                data: updatedBooks,
                pagination: hasPagination
                    ? {
                          total,
                          page: Number(page),
                          limit: Number(limit),
                      }
                    : null,
                meta: {
                    ...meta,
                    totalBooks: total,
                },
            });
        }

        // Build bundle filter — default to admin bundles unless overridden.
        // Allow optional `bundleType` and `status` query params to refine results.
        const bundleFilter = { deletedAt: null };

        if (req.query.bundleType) {
            bundleFilter.bundleType = req.query.bundleType;
        } else {
            // default behavior: show admin bundles only
            bundleFilter.bundleType = 'admin';
        }

        if (req.query.status) {
            bundleFilter.status = req.query.status;
        }

        if (search) {
            bundleFilter.title = { $regex: search, $options: 'i' };
        }

        if (resolvedBranchIds && resolvedBranchIds.length) {
            bundleFilter.academicDistribution = { $elemMatch: { branchId: { $in: resolvedBranchIds } } };
        }

        if (semester !== undefined && semester !== null && semester !== '') {
            bundleFilter.academicDistribution = bundleFilter.academicDistribution || {};
            bundleFilter.academicDistribution.$elemMatch = bundleFilter.academicDistribution.$elemMatch || {};
            bundleFilter.academicDistribution.$elemMatch.semesters = Number(semester);
        }

        // If caller requested only bundles, paginate bundles if page/limit provided
        if (itemType === 'bundle') {
            const bundleTotal = await StudentBookBundle.countDocuments(bundleFilter);
            const bundleQuery = StudentBookBundle.find(bundleFilter).sort({ createdAt: -1 });
            if (hasPagination) bundleQuery.skip(skip).limit(Number(limit));
            const bundles = await bundleQuery.exec();
            const formattedBundles = await Promise.all(bundles.map((bundle) => formatBundleWithAcademic(bundle)));

            return res.status(status.OK).json({
                success: true,
                bundles: formattedBundles,
                pagination: hasPagination
                    ? {
                          total: bundleTotal,
                          page: Number(page),
                          limit: Number(limit),
                      }
                    : null,
                meta: {
                    totalBundles: bundleTotal,
                },
            });
        }

        // Default: return both books and bundles (bundles filtered to admin+active)
        const [bundleCount, bundles] = await Promise.all([
            StudentBookBundle.countDocuments(bundleFilter),
            StudentBookBundle.find(bundleFilter).sort({ createdAt: -1 }),
        ]);

        const formattedBundles = await Promise.all(bundles.map((bundle) => formatBundleWithAcademic(bundle)));

        return res.status(status.OK).json({
            success: true,
            data: updatedBooks,
            bundles: formattedBundles,
            pagination: hasPagination
                ? {
                      total,
                      page: Number(page),
                      limit: Number(limit),
                  }
                : null,
            meta: {
                ...meta,
                totalBooks: total,
                totalBundles: bundleCount,
                totalItems: total + bundleCount,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getBookById = async (req, res) => {
    try {
        const data = await Book.findOne({
            _id: req.params.id,
            deletedAt: null,
        });

        if (!data) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Book not found',
            });
        }

        const enrichedDistribution = [];

        for (let item of data.academicDistribution) {
            const branch = await Branch.findById(item.branchId);
            if (!branch) continue;

            const department = await Department.findById(branch.departmentId);
            const college = department ? await College.findById(department.collegeId) : null;
            const university = college ? await University.findById(college.universityId) : null;

            enrichedDistribution.push({
                branchId: branch._id,
                branchName: branch.name,
                departmentId: department?._id,
                departmentName: department?.name,
                collegeId: college?._id,
                collegeName: college?.name,
                universityId: university?._id,
                universityName: university?.name,
                semesters: item.semesters,
            });
        }

        const responseData = {
            ...data.toObject(),
            coverImage: getBookImageUrl(data.coverImage),
            academicDistribution: enrichedDistribution,
        };

        return res.status(status.OK).json({
            success: true,
            data: responseData,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getBundleById = async (req, res) => {
    try {
        const bundle = await StudentBookBundle.findOne({
            _id: req.params.id,
            deletedAt: null,
        });

        if (!bundle) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Bundle not found',
            });
        }

        const bundleData = await formatBundleWithAcademic(bundle);
        const bookIds = Array.isArray(bundle.bookIds) ? bundle.bookIds : [];
        const books = await Book.find({
            _id: { $in: bookIds },
            deletedAt: null,
        }).sort({ createdAt: -1 });

        const enrichedBooks = books.map((book) => ({
            ...book.toObject(),
            coverImage: getBookImageUrl(book.coverImage),
        }));

        return res.status(status.OK).json({
            success: true,
            data: {
                ...bundleData,
                books: enrichedBooks,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updateBook = async (req, res) => {
    try {
        sanitizeData(req.body);
        const updateData = { ...req.body };

        const existingBook = await Book.findOne({
            _id: req.params.id,
            deletedAt: null,
        });

        if (!existingBook) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Book not found',
            });
        }

        if (updateData.academicDistribution && typeof updateData.academicDistribution === 'string') {
            updateData.academicDistribution = JSON.parse(updateData.academicDistribution);
        }

        if (updateData.academicDistribution) {
            const processedDistribution = [];
            const branchSet = new Set();

            for (const item of updateData.academicDistribution) {
                const key = (item.collegeId || 'any') + '_' + item.branchId;
                if (branchSet.has(key)) {
                    return res.status(status.BadRequest).json({
                        success: false,
                        message: 'Duplicate branchId in academicDistribution for same college',
                    });
                }

                branchSet.add(key);

                const branch = await Branch.findById(item.branchId);

                if (!branch) {
                    return res.status(status.BadRequest).json({
                        success: false,
                        message: 'Invalid branchId',
                    });
                }

                if (item.semesters && item.semesters.length > 0) {
                    const invalidSem = item.semesters.some((sem) => sem > branch.duration || sem < 1);

                    if (invalidSem) {
                        return res.status(status.BadRequest).json({
                            success: false,
                            message: `Semester exceeds branch duration (${branch.duration})`,
                        });
                    }
                }

                let collegeName = undefined;
                if (item.collegeId) {
                    const College = require('../models/college.model');
                    const college = await College.findById(item.collegeId);
                    if (college) collegeName = college.name;
                }

                processedDistribution.push({
                    collegeId: item.collegeId,
                    collegeName: collegeName,
                    branchId: branch._id,
                    branchName: branch.name,
                    semesters: item.semesters || [],
                });
            }

            updateData.academicDistribution = processedDistribution;
        }

        if (updateData.isbn) {
            updateData.isbn = updateData.isbn.trim();

            const duplicateBook = await Book.findOne({
                isbn: updateData.isbn,
                deletedAt: null,
                _id: { $ne: existingBook._id },
            });

            if (duplicateBook) {
                return res.status(status.Conflict).json({
                    success: false,
                    message: 'Book with this ISBN already exists',
                });
            }
        }

        if (req.file) {
            updateData.coverImage = `/uploads/books/${req.file.filename}`;
        }

        // Check old stock vs new stock
        const oldStock = Number(existingBook.stock || 0);
        const newStock = updateData.stock !== undefined ? Number(updateData.stock || 0) : oldStock;

        const data = await Book.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, updateData, { returnDocument: 'after' });

        if (oldStock === 0 && newStock > 0) {
            try {
                const SavedBook = require('../models/savedBook.model');
                const Notification = require('../models/notification.model');
                const wishlistEntries = await SavedBook.find({ bookId: data._id, deletedAt: null });
                if (wishlistEntries.length > 0) {
                    const notificationsToCreate = wishlistEntries.map(entry => ({
                        type: 'order_status_change',
                        target: 'student',
                        studentId: entry.studentId,
                        title: 'Wishlist Book Back in Stock!',
                        message: `Great news! The book "${data.title}" by ${data.author || 'Unknown'} from your wishlist is now back in stock and available for purchase!`,
                    }));
                    const createdNotifs = await Notification.insertMany(notificationsToCreate);
                    console.log(`✅ (updateBook) Wishlist back-in-stock notifications sent to ${createdNotifs.length} students.`);
                    
                    try {
                        const { sendNotification } = require('../utils/socket');
                        for (const notif of createdNotifs) {
                            sendNotification('student', 'new_notification', notif);
                        }
                    } catch (socketErr) {
                        console.error('❌ Failed to emit wishlist back-in-stock socket events:', socketErr);
                    }
                }
            } catch (notifErr) {
                console.error('❌ Wishlist back-in-stock notification flow failed in updateBook:', notifErr);
            }
        }

        return res.status(status.OK).json({
            success: true,
            message: 'Book updated successfully',
            data,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.deleteBook = async (req, res) => {
    try {
        const data = await Book.findOneAndDelete({
            _id: req.params.id,
        });

        if (!data) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Book not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            message: 'Book permanently deleted successfully',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getHierarchyAdvanced = async (req, res) => {
    try {
        const { search, page, limit, semester } = req.query;

        const regex = search ? new RegExp(search, 'i') : null;
        const sem = semester ? Number(semester) : null;

        let result = [];
        const total = await University.countDocuments({ deletedAt: null });

        let universityQuery = University.find({ deletedAt: null }).sort({ createdAt: -1 });

        let currentPage = null;
        let currentLimit = null;

        if (page && limit) {
            const pageNumber = Number(page);
            const limitNumber = Number(limit);
            const skip = (pageNumber - 1) * limitNumber;

            universityQuery = universityQuery.skip(skip).limit(limitNumber);
            currentPage = pageNumber;
            currentLimit = limitNumber;
        }

        const universities = await universityQuery;

        for (let uni of universities) {
            const colleges = await College.find({
                universityId: uni._id,
                deletedAt: null,
            });

            const collegeData = [];

            for (let col of colleges) {
                const departments = await Department.find({
                    collegeId: col._id,
                    deletedAt: null,
                });

                const deptData = [];

                for (let dep of departments) {
                    const branches = await Branch.find({
                        departmentId: dep._id,
                        collegeId: col._id,
                        deletedAt: null,
                    });

                    const branchData = branches
                        .filter((b) => {
                            if (!b.duration) return false;

                            const matchSem = !sem || b.duration >= sem;

                            const matchSearch =
                                !search || regex.test(uni.name) || regex.test(col.name) || regex.test(dep.name) || regex.test(b.name);

                            return matchSem && matchSearch;
                        })
                        .map((b) => ({
                            branchId: b._id,
                            branchName: b.name,
                            semesters: Array.from({ length: b.duration }, (_, i) => i + 1),
                        }));

                    if (branchData.length) {
                        deptData.push({
                            departmentId: dep._id,
                            departmentName: dep.name,
                            branches: branchData,
                        });
                    }
                }

                if (deptData.length) {
                    collegeData.push({
                        collegeId: col._id,
                        collegeName: col.name,
                        departments: deptData,
                    });
                }
            }

            if (collegeData.length) {
                result.push({
                    universityId: uni._id,
                    universityName: uni.name,
                    colleges: collegeData,
                });
            }
        }

        return res.status(status.OK).json({
            success: true,
            data: result,
            ...(currentPage && currentLimit
                ? {
                      pagination: {
                          total,
                          page: currentPage,
                          limit: currentLimit,
                          totalPages: Math.ceil(total / currentLimit),
                      },
                  }
                : {}),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getBookList = async (req, res) => {
    try {
        const books = await Book.find().select('_id title').sort({ title: 1 });

        return res.status(status.OK).json({
            success: true,
            data: books,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
