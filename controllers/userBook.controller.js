const Book = require('../models/book.model');
const Branch = require('../models/branch.model');
const Department = require('../models/department.model');
const College = require('../models/college.model');
const University = require('../models/university.model');
const Student = require('../models/student.model');
const StudentBookBundle = require('../models/studentBookBundle.model');
const status = require('../utils/statusCodes');
const { getBookImageUrl, getImagekitUrl } = require('../utils/imageUrl');

const formatAdminBundle = (bundle) => ({
    _id: bundle._id,
    title: bundle.title,
    bundleType: bundle.bundleType,
    bundleImage: getImagekitUrl(bundle.bundleImage),
    bundleOriginalPrice: bundle.bundleOriginalPrice,
    bundleSellingPrice: bundle.bundleSellingPrice,
    totalBooks: Array.isArray(bundle.bookIds) ? bundle.bookIds.length : 0,
    bookIds: Array.isArray(bundle.bookIds) ? bundle.bookIds : [],
    userBookStatus: bundle.userBookStatus,
    adminStatus: bundle.adminStatus,
    createdByAdminName: bundle.createdByAdminName,
    createdAt: bundle.createdAt,
    updatedAt: bundle.updatedAt,
});

const formatBundleWithAcademic = async (bundle) => {
    const base = formatAdminBundle(bundle);

    // Enrich academicDistribution with branch/department/college/university names
    const academic = Array.isArray(bundle.academicDistribution) ? bundle.academicDistribution : [];
    if (!academic.length) {
        base.academicDistribution = [];
        return base;
    }

    const branchIds = [...new Set(academic.map((d) => String(d.branchId)).filter(Boolean))];
    const branches = await Branch.find({ _id: { $in: branchIds }, deletedAt: null });
    const departmentIds = [...new Set(branches.map((b) => String(b.departmentId)).filter(Boolean))];
    const departments = await Department.find({ _id: { $in: departmentIds }, deletedAt: null });
    const collegeIds = [...new Set(departments.map((d) => String(d.collegeId)).filter(Boolean))];
    const colleges = await College.find({ _id: { $in: collegeIds }, deletedAt: null });
    const universityIds = [...new Set(colleges.map((c) => String(c.universityId)).filter(Boolean))];
    const universities = await University.find({ _id: { $in: universityIds }, deletedAt: null });

    const branchMap = new Map(branches.map((b) => [String(b._id), b]));
    const deptMap = new Map(departments.map((d) => [String(d._id), d]));
    const collegeMap = new Map(colleges.map((c) => [String(c._id), c]));
    const uniMap = new Map(universities.map((u) => [String(u._id), u]));

    base.academicDistribution = academic.map((dist) => {
        const branch = branchMap.get(String(dist.branchId)) || {};
        const department = deptMap.get(String(branch.departmentId)) || {};
        const college = collegeMap.get(String(department.collegeId)) || {};
        const university = uniMap.get(String(college.universityId)) || {};

        return {
            branchId: dist.branchId,
            branchName: branch.name || null,
            departmentId: department._id || null,
            departmentName: department.name || null,
            collegeId: college._id || null,
            collegeName: college.name || null,
            universityId: university._id || null,
            universityName: university.name || null,
            semesters: Array.isArray(dist.semesters) ? dist.semesters : [],
        };
    });

    return base;
};

const formatBundleDetail = async (bundle) => {
    const bundleData = await formatBundleWithAcademic(bundle);
    const bookIds = Array.isArray(bundle.bookIds) ? bundle.bookIds : [];
    const books = await Book.find({
        _id: { $in: bookIds },
        deletedAt: null,
        status: 'Active',
    }).sort({ createdAt: -1 });

    return {
        ...bundleData,
        books: books.map((book) => ({
            ...book.toObject(),
            coverImage: getBookImageUrl(book.coverImage),
        })),
    };
};

exports.getPublicBooks = async (req, res) => {
    try {
        const {
            search,
            bookType,
            language,
            publisherId,
            universityId,
            collegeId,
            departmentId,
            branchId,
            semester,
            minPrice,
            maxPrice,
            page,
            limit,
            itemType,
        } = req.query;

        const filter = {
            deletedAt: null,
            status: 'Active',
        };

        if (bookType) {
            filter.bookType = bookType;
        }

        if (language) {
            filter.language = { $regex: language, $options: 'i' };
        }

        if (publisherId) {
            filter.publisherId = publisherId;
        }

        if (minPrice || maxPrice) {
            filter.sellingPrice = {};
            if (minPrice) filter.sellingPrice.$gte = Number(minPrice);
            if (maxPrice) filter.sellingPrice.$lte = Number(maxPrice);
        }

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { author: { $regex: search, $options: 'i' } },
                { publisherName: { $regex: search, $options: 'i' } },
                { isbn: { $regex: search, $options: 'i' } },
                { language: { $regex: search, $options: 'i' } },
                { edition: { $regex: search, $options: 'i' } },
            ];
        }

        let resolvedBranchIds = null;

        if (universityId || collegeId || departmentId || branchId) {
            let allowedDepartmentIds = null;

            if (collegeId || universityId) {
                let collegeIds = [];

                if (collegeId) {
                    collegeIds = [collegeId];
                } else {
                    const colleges = await College.find({
                        universityId,
                        deletedAt: null,
                    }).select('_id');
                    collegeIds = colleges.map((college) => college._id);
                }

                if (!collegeIds.length) {
                    return res.status(status.OK).json({
                        success: true,
                        data: [],
                        pagination: null,
                        total: 0,
                    });
                }

                const departments = await Department.find({
                    collegeId: { $in: collegeIds },
                    deletedAt: null,
                }).select('_id');

                allowedDepartmentIds = departments.map((department) => String(department._id));

                if (!allowedDepartmentIds.length) {
                    return res.status(status.OK).json({
                        success: true,
                        data: [],
                        pagination: null,
                        total: 0,
                    });
                }
            }

            if (departmentId) {
                if (allowedDepartmentIds) {
                    if (!allowedDepartmentIds.includes(String(departmentId))) {
                        return res.status(status.OK).json({
                            success: true,
                            data: [],
                            pagination: null,
                            total: 0,
                        });
                    }
                    allowedDepartmentIds = [String(departmentId)];
                } else {
                    allowedDepartmentIds = [String(departmentId)];
                }
            }

            const branchFilter = {
                deletedAt: null,
            };

            if (branchId) {
                branchFilter._id = branchId;
            }

            if (allowedDepartmentIds) {
                branchFilter.departmentId = { $in: allowedDepartmentIds };
            }

            const branches = await Branch.find(branchFilter).select('_id');
            resolvedBranchIds = branches.map((branch) => String(branch._id));

            if (!resolvedBranchIds.length) {
                return res.status(status.OK).json({
                    success: true,
                    data: [],
                    pagination: null,
                    total: 0,
                });
            }

            filter.academicDistribution = {
                $elemMatch: {
                    branchId: { $in: resolvedBranchIds },
                },
            };
        }

        let books = await Book.find(filter).sort({ createdAt: -1 });

        if ((branchId || resolvedBranchIds) && semester) {
            const semesterNumber = Number(semester);
            const branchIdsSet = new Set((resolvedBranchIds || [String(branchId)]).map(String));

            books = books.filter((book) =>
                book.academicDistribution.some(
                    (dist) =>
                        branchIdsSet.has(String(dist.branchId)) &&
                        (!dist.semesters || dist.semesters.length === 0 || dist.semesters.includes(semesterNumber)),
                ),
            );
        }

        const hasPagination = page && limit;

        const updatedBooks = books.map((book) => ({
            ...book.toObject(),
            coverImage: getBookImageUrl(book.coverImage),
        }));

        // If caller requested only books, return paginated or full books
        if (itemType === 'book') {
            if (!hasPagination) {
                return res.status(status.OK).json({ success: true, data: updatedBooks, pagination: null, total: updatedBooks.length });
            }

            const pageNumber = Number(page);
            const limitNumber = Number(limit);
            const skip = (pageNumber - 1) * limitNumber;
            const paginatedBooks = updatedBooks.slice(skip, skip + limitNumber);

            return res.status(status.OK).json({
                success: true,
                data: paginatedBooks,
                pagination: {
                    total: updatedBooks.length,
                    page: pageNumber,
                    limit: limitNumber,
                    totalPages: Math.ceil(updatedBooks.length / limitNumber),
                },
            });
        }

        // Build bundle filter: only admin bundles and active status
        const bundleFilter = { deletedAt: null, bundleType: 'admin', status: 'active' };
        if (search) bundleFilter.title = { $regex: search, $options: 'i' };
        if (resolvedBranchIds && resolvedBranchIds.length) {
            bundleFilter.academicDistribution = { $elemMatch: { branchId: { $in: resolvedBranchIds } } };
        }
        if (semester !== undefined && semester !== null && semester !== '') {
            bundleFilter.academicDistribution = bundleFilter.academicDistribution || {};
            bundleFilter.academicDistribution.$elemMatch = bundleFilter.academicDistribution.$elemMatch || {};
            bundleFilter.academicDistribution.$elemMatch.semesters = Number(semester);
        }

        // If caller requested only bundles
        if (itemType === 'bundle') {
            const bundleTotal = await StudentBookBundle.countDocuments(bundleFilter);
            const bundleQuery = StudentBookBundle.find(bundleFilter).sort({ createdAt: -1 });
            if (hasPagination) {
                const pageNumber = Number(page);
                const limitNumber = Number(limit);
                const skip = (pageNumber - 1) * limitNumber;
                bundleQuery.skip(skip).limit(limitNumber);
            }
            const bundles = await bundleQuery.exec();
            const formattedBundles = await Promise.all(bundles.map((b) => formatBundleWithAcademic(b)));

            return res.status(status.OK).json({
                success: true,
                bundles: formattedBundles,
                pagination: hasPagination
                    ? { total: bundleTotal, page: Number(page), limit: Number(limit) }
                    : null,
                meta: { totalBundles: bundleTotal },
            });
        }

        // Default: return both books and bundles
        const [bundleCount, bundles] = await Promise.all([
            StudentBookBundle.countDocuments(bundleFilter),
            StudentBookBundle.find(bundleFilter).sort({ createdAt: -1 }),
        ]);
        const formattedBundles = await Promise.all(bundles.map((b) => formatBundleWithAcademic(b)));

        if (!hasPagination) {
            return res.status(status.OK).json({ success: true, data: updatedBooks, bundles: formattedBundles, pagination: null, total: updatedBooks.length, meta: { totalBundles: bundleCount } });
        }

        const pageNumber = Number(page);
        const limitNumber = Number(limit);
        const skip = (pageNumber - 1) * limitNumber;
        const paginatedBooks = updatedBooks.slice(skip, skip + limitNumber);

        return res.status(status.OK).json({
            success: true,
            data: paginatedBooks,
            bundles: formattedBundles,
            pagination: { total: updatedBooks.length, page: pageNumber, limit: limitNumber, totalPages: Math.ceil(updatedBooks.length / limitNumber) },
            meta: { totalBooks: updatedBooks.length, totalBundles: bundleCount, totalItems: updatedBooks.length + bundleCount },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getBooksForLoggedInStudent = async (req, res) => {
    try {
        const { search, bookType, language, minPrice, maxPrice, page, limit } = req.query;

        const student = await Student.findOne({
            _id: req.user.id,
            deletedAt: null,
        }).select('branchId currentSemester academicDetailsCompleted');

        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
            });
        }

        if (!student.academicDetailsCompleted || !student.branchId) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Please complete academic details first',
            });
        }

        const filter = {
            deletedAt: null,
            status: 'Active',
            academicDistribution: {
                $elemMatch: {
                    branchId: student.branchId,
                },
            },
        };

        if (bookType) {
            filter.bookType = bookType;
        }

        if (language) {
            filter.language = { $regex: language, $options: 'i' };
        }

        if (minPrice || maxPrice) {
            filter.sellingPrice = {};
            if (minPrice) filter.sellingPrice.$gte = Number(minPrice);
            if (maxPrice) filter.sellingPrice.$lte = Number(maxPrice);
        }

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { author: { $regex: search, $options: 'i' } },
                { publisherName: { $regex: search, $options: 'i' } },
                { isbn: { $regex: search, $options: 'i' } },
                { language: { $regex: search, $options: 'i' } },
                { edition: { $regex: search, $options: 'i' } },
            ];
        }

        let books = await Book.find(filter).sort({ createdAt: -1 });

        if (student.currentSemester) {
            books = books.filter((book) =>
                book.academicDistribution.some(
                    (dist) =>
                        String(dist.branchId) === String(student.branchId) &&
                        (!dist.semesters || dist.semesters.length === 0 || dist.semesters.includes(student.currentSemester)),
                ),
            );
        }

        const hasPagination = page && limit;

        if (!hasPagination) {
            const updatedBooks = books.map((book) => ({
                ...book.toObject(),
                coverImage: getBookImageUrl(book.coverImage),
            }));

            return res.status(status.OK).json({
                success: true,
                data: updatedBooks,
                pagination: null,
                total: updatedBooks.length,
                studentAcademicContext: {
                    branchId: student.branchId,
                    semester: student.currentSemester || null,
                },
            });
        }

        const pageNumber = Number(page);
        const limitNumber = Number(limit);
        const skip = (pageNumber - 1) * limitNumber;
        const paginatedBooks = books.slice(skip, skip + limitNumber).map((book) => ({
            ...book.toObject(),
            coverImage: getBookImageUrl(book.coverImage),
        }));

        return res.status(status.OK).json({
            success: true,
            data: paginatedBooks,
            pagination: {
                total: books.length,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(books.length / limitNumber),
            },
            studentAcademicContext: {
                branchId: student.branchId,
                semester: student.currentSemester || null,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getPublicBundleById = async (req, res) => {
    try {
        const bundle = await StudentBookBundle.findOne({
            _id: req.params.id,
            deletedAt: null,
            bundleType: 'admin',
            status: 'active',
        });

        if (!bundle) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Bundle not found',
            });
        }

        const data = await formatBundleDetail(bundle);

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
