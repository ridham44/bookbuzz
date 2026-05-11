const Book = require('../models/book.model');
const Branch = require('../models/branch.model');
const Department = require('../models/department.model');
const College = require('../models/college.model');
const Student = require('../models/student.model');
const status = require('../utils/statusCodes');
const { getBookImageUrl } = require('../utils/imageUrl');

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
