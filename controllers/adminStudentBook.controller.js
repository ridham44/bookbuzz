const mongoose = require("mongoose");
const Book = require('../models/book.model');
const StudentBook = require("../models/studentBook.model");
const StudentBookBundle = require("../models/studentBookBundle.model");
const Branch = require('../models/branch.model');
const Department = require('../models/department.model');
const College = require('../models/college.model');
const University = require('../models/university.model');
const Notification = require("../models/notification.model");
const status = require("../utils/statusCodes");
const { getImagekitUrl } = require("../utils/imageUrl");
const uploadToImagekit = require('../utils/uploadToImagekit');

const formatStudentBookList = (book) => {
  return {
    _id: book._id,
    userId: book.userId?._id || book.userId,
    userName: book.userId?.fullName || book.userId?.name || "",
    userEmail: book.userId?.email || "",
    userPhone: book.userId?.phone || "",
    title: book.title,
    author: book.author,
    publisherName: book.publisherName,
    images: Array.isArray(book.images)
      ? book.images.map((img) => getImagekitUrl(img))
      : [],
    userBookStatus: book.userBookStatus,
    adminStatus: book.adminStatus,
    originalPrice: Number(book.originalPrice || 0),
    estimatedEarningPrice: Number(book.estimatedEarningPrice || 0),
  };
};

const formatRelation = (relation) => {
  if (!relation) {
    return null;
  }

  return {
    _id: relation._id || relation.id || relation,
    name: relation.name || "",
  };
};

const formatBundleBook = (book) => {
  const bookObject = book.toObject ? book.toObject() : book;
  const quantity = Number(bookObject.quantity || 1);
  const originalPrice = Number(bookObject.originalPrice || 0);
  const sellingPrice = Number(bookObject.sellingPrice ?? bookObject.estimatedEarningPrice ?? 0);
  const effectiveUnitPrice = bookObject.estimatedEarningPrice !== undefined && bookObject.estimatedEarningPrice !== null
    ? Number(bookObject.estimatedEarningPrice || 0)
    : sellingPrice;
  const university =
    bookObject.university || formatRelation(bookObject.universityId);
  const college = bookObject.college || formatRelation(bookObject.collegeId);
  const branchSource = bookObject.branch || bookObject.branchId;
  const departmentSource =
    branchSource?.department || branchSource?.departmentId;

  return {
    ...bookObject,
    images: Array.isArray(bookObject.images)
      ? bookObject.images.map((img) => getImagekitUrl(img))
      : [],
    originalPrice,
    sellingPrice,
    estimatedEarningPrice: effectiveUnitPrice,
    university,
    college,
    branch: branchSource
      ? {
          _id: branchSource._id || branchSource.id || branchSource,
          name: branchSource.name || "",
          department: departmentSource
            ? {
                _id:
                  departmentSource._id ||
                  departmentSource.id ||
                  departmentSource,
                name: departmentSource.name || "",
              }
            : null,
        }
      : null,
    totalPrice: effectiveUnitPrice * quantity,
  };
};

const calculateBundleSummary = (books = []) => {
  const totalQuantity = books.reduce(
    (sum, book) => sum + Number(book.quantity || 0),
    0,
  );
  const totalOriginalPrice = books.reduce(
    (sum, book) =>
      sum + Number(book.originalPrice || 0) * Number(book.quantity || 0),
    0,
  );
  const totalEstimatedEarningPrice = books.reduce(
    (sum, book) =>
      sum +
      Number(book.estimatedEarningPrice || book.sellingPrice || 0) * Number(book.quantity || 0),
    0,
  );
  const exchangeEnabledBooks = books.filter(
    (book) => book.exchangeEnabled,
  ).length;

  return {
    totalBooks: books.length,
    totalQuantity,
    totalOriginalPrice,
    totalEstimatedEarningPrice,
    totalSellingPrice: totalEstimatedEarningPrice,
    exchangeEnabledBooks,
    averageEstimatedEarningPrice:
      totalQuantity > 0 ? totalEstimatedEarningPrice / totalQuantity : 0,
    averageSellingPrice:
      totalQuantity > 0 ? totalEstimatedEarningPrice / totalQuantity : 0,
  };
};

const buildBundleResponse = (bundle, books = []) => {
  const formattedBooks = books.map(formatBundleBook);
  const summary = calculateBundleSummary(formattedBooks);

  return {
    _id: bundle._id,
    userId: bundle.userId?._id || bundle.userId,
    userName: bundle.userId?.fullName || bundle.userId?.name || "",
    userEmail: bundle.userId?.email || "",
    userPhone: bundle.userId?.phone || "",
    bundleType: bundle.bundleType || 'student',
    createdByAdminId: bundle.createdByAdminId?._id || bundle.createdByAdminId || null,
    createdByAdminName: bundle.createdByAdminName || '',
    bundleImage: getImagekitUrl(bundle.bundleImage),
    bundleOriginalPrice: Number(bundle.bundleOriginalPrice || 0),
    bundleSellingPrice: Number(bundle.bundleSellingPrice || 0),
    title: bundle.title || null,
    academicDistribution: bundle.academicDistribution || [],
    userBookStatus: bundle.userBookStatus,
    adminStatus: bundle.adminStatus,
    adminPricePercentage: bundle.adminPricePercentage,
    adminSuggestedPrice: bundle.adminSuggestedPrice,
    adminDescription: bundle.adminDescription,
    rejectionReason: bundle.rejectionReason,
    bookIds: Array.isArray(bundle.bookIds)
      ? bundle.bookIds
          .map((bookId) => String(bookId?._id || bookId))
          .filter(Boolean)
      : [],
    books: formattedBooks,
    summary,
    createdAt: bundle.createdAt,
    updatedAt: bundle.updatedAt,
  };
};

const normalizeAdminItemType = (value) => {
  if (!value) {
    return "all";
  }

  const normalized = String(value).toLowerCase();
  return ["book", "bundle", "all"].includes(normalized) ? normalized : null;
};

const getBundledBookIdSet = async () => {
  const bundledBooks = await StudentBookBundle.find({ deletedAt: null, bundleType: 'student' }).select(
    "bookIds",
  );
  const bundledBookIds = new Set();

  bundledBooks.forEach((bundle) => {
    (bundle.bookIds || []).forEach((bookId) => {
      bundledBookIds.add(String(bookId));
    });
  });

  return bundledBookIds;
};

const buildAdminBookListItem = (book) => ({
  itemType: "book",
  ...formatStudentBookList(book),
  saleStatus: book.saleStatus,
  createdAt: book.createdAt,
  updatedAt: book.updatedAt,
});

const buildAdminBundleListItem = (bundle) => ({
  itemType: "bundle",
  ...buildBundleResponse(bundle, bundle.bookIds || []),
});

const loadBundleBooks = async (bundle) => {
  const bundleBookIds = Array.isArray(bundle.bookIds)
    ? bundle.bookIds.map((bookId) => String(bookId?._id || bookId)).filter(Boolean)
    : [];

  if (bundleBookIds.length === 0) {
    return [];
  }

  if (bundle.bundleType === 'admin') {
    const books = await Book.find({
      _id: { $in: bundleBookIds },
      deletedAt: null,
    });

    const booksById = new Map(books.map((book) => [String(book._id), book]));
    return bundleBookIds.map((bookId) => booksById.get(String(bookId))).filter(Boolean);
  }

  return bundle.bookIds || [];
};

const paginateItems = (items, page, limit) => {
  const pageNumber = Number(page);
  const limitNumber = Number(limit);
  const skip = (pageNumber - 1) * limitNumber;

  return {
    items: items.slice(skip, skip + limitNumber),
    pagination: {
      total: items.length,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(items.length / limitNumber),
    },
  };
};

const buildBookFilter = (query = {}, excludedBookIds = []) => {
  const { search, adminStatus, userBookStatus, saleStatus } = query;

  const filter = {
    deletedAt: null,
  };

  if (excludedBookIds.length > 0) {
    filter._id = { $nin: excludedBookIds };
  }

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { author: { $regex: search, $options: "i" } },
      { isbn: { $regex: search, $options: "i" } },
      { publisherName: { $regex: search, $options: "i" } },
    ];
  }

  if (adminStatus) {
    filter.adminStatus = adminStatus;
  }

  if (userBookStatus) {
    filter.userBookStatus = userBookStatus;
  }

  if (saleStatus) {
    filter.saleStatus = saleStatus;
  }

  return filter;
};

const countBookStatusTotals = async (excludedBookIds = []) => {
  const filter = {
    deletedAt: null,
  };

  if (excludedBookIds.length > 0) {
    filter._id = { $nin: excludedBookIds };
  }

  const [pendingBooks, acceptedBooks, rejectedBooks] = await Promise.all([
    StudentBook.countDocuments({ ...filter, adminStatus: "pending" }),
    StudentBook.countDocuments({ ...filter, adminStatus: "accepted" }),
    StudentBook.countDocuments({ ...filter, adminStatus: "rejected" }),
  ]);

  return {
    pendingBooks,
    acceptedBooks,
    rejectedBooks,
  };
};

const buildBundleFilter = (query = {}) => {
  const { search, adminStatus, userBookStatus, bundleType } = query;

  const filter = {
    deletedAt: null,
  };

  if (search) {
    filter.$or = [{ title: { $regex: search, $options: "i" } }];
  }

  if (adminStatus) {
    filter.adminStatus = adminStatus;
  }

  if (userBookStatus) {
    filter.userBookStatus = userBookStatus;
  }

    if (bundleType) {
        filter.bundleType = bundleType;
    }

  return filter;
};

const normalizeBookIds = (bookIds) => {
    if (Array.isArray(bookIds)) {
        return bookIds;
    }

    if (typeof bookIds === 'string') {
        try {
            const parsed = JSON.parse(bookIds);
            return Array.isArray(parsed) ? parsed : null;
        } catch (error) {
            return null;
        }
    }

    return null;
};

exports.createAdminStudentBookBundle = async (req, res) => {
    try {
        const title = req.body.title ? String(req.body.title).trim() : '';
        const bookIds = normalizeBookIds(req.body.bookIds);
        const bundleImage = await uploadToImagekit(req.file, '/studentBookBundles');

        if (!bundleImage) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'bundleImage is required',
            });
        }

        if (!bookIds || bookIds.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'bookIds is required',
            });
        }

        const uniqueBookIds = [...new Set(bookIds.map((bookId) => String(bookId).trim()).filter(Boolean))];

        if (uniqueBookIds.length === 0) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'bookIds is required',
            });
        }

        const invalidBookId = uniqueBookIds.find((bookId) => !mongoose.Types.ObjectId.isValid(bookId));

        if (invalidBookId) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'All bookIds must be valid MongoDB ObjectIds',
            });
        }

        const books = await Book.find({
            _id: { $in: uniqueBookIds },
            deletedAt: null,
        });

        if (books.length !== uniqueBookIds.length) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'One or more books were not found',
            });
        }

        const bundledBookIds = await getBundledBookIdSet();
        const alreadyBundledBookId = uniqueBookIds.find((bookId) => bundledBookIds.has(String(bookId)));

        if (alreadyBundledBookId) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'One or more books are already part of another bundle',
            });
        }

        // Parse and validate optional academicDistribution (branchId + semesters)
        let processedAcademicDistribution = [];
        if (req.body.academicDistribution !== undefined && req.body.academicDistribution !== null && req.body.academicDistribution !== '') {
          let parsedAcademic = req.body.academicDistribution;
          if (typeof parsedAcademic === 'string') {
            try {
              parsedAcademic = JSON.parse(parsedAcademic);
            } catch (err) {
              return res.status(status.BadRequest).json({ success: false, message: 'academicDistribution must be a valid JSON array' });
            }
          }

          if (!Array.isArray(parsedAcademic)) {
            return res.status(status.BadRequest).json({ success: false, message: 'academicDistribution must be an array' });
          }

          const branchSet = new Set();
          for (const item of parsedAcademic) {
            if (!item || !item.branchId || !mongoose.Types.ObjectId.isValid(String(item.branchId))) {
              return res.status(status.BadRequest).json({ success: false, message: 'Each academicDistribution item must include a valid branchId' });
            }

            if (branchSet.has(String(item.branchId))) {
              return res.status(status.BadRequest).json({ success: false, message: 'Duplicate branchId in academicDistribution' });
            }

            const branch = await Branch.findById(item.branchId);
            if (!branch) {
              return res.status(status.BadRequest).json({ success: false, message: `Invalid branchId: ${item.branchId}` });
            }

            const department = branch.departmentId ? await Department.findById(branch.departmentId) : null;
            const college = department && department.collegeId ? await College.findById(department.collegeId) : null;
            const university = college && college.universityId ? await University.findById(college.universityId) : null;

            const semesters = Array.isArray(item.semesters) ? item.semesters.map((s) => Number(s)).filter((n) => !Number.isNaN(n) && n >= 1) : [];
            const invalidSem = semesters.some((sem) => sem < 1 || (branch.duration && sem > branch.duration));
            if (invalidSem) {
              return res.status(status.BadRequest).json({ success: false, message: `One or more semesters exceed branch duration (${branch.duration}) or are invalid` });
            }

            branchSet.add(String(item.branchId));
            processedAcademicDistribution.push({
              universityId: university?._id || null,
              collegeId: college?._id || null,
              departmentId: department?._id || null,
              branchId: branch._id,
              semesters,
            });
          }
        }

        const bundleOriginalPriceInput = req.body.bundleOriginalPrice ?? req.body.originalPrice;
        const bundleSellingPriceInput = req.body.bundleSellingPrice ?? req.body.sellingPrice;
        const bundleOriginalPrice = bundleOriginalPriceInput !== undefined && bundleOriginalPriceInput !== null && bundleOriginalPriceInput !== ''
          ? Number(bundleOriginalPriceInput)
          : books.reduce((sum, book) => sum + Number(book.originalPrice || 0), 0);
        const bundleSellingPrice = bundleSellingPriceInput !== undefined && bundleSellingPriceInput !== null && bundleSellingPriceInput !== ''
          ? Number(bundleSellingPriceInput)
          : books.reduce((sum, book) => sum + Number(book.sellingPrice || 0), 0);

        const createdBundle = await StudentBookBundle.create({
            userId: null,
            createdByAdminId: req.user.id,
            createdByAdminName: req.user.name || '',
            bundleType: 'admin',
            bundleImage: bundleImage.filePath,
          bundleOriginalPrice,
          bundleSellingPrice,
            title,
            academicDistribution: processedAcademicDistribution,
            userBookStatus: 'sell',
            adminStatus: 'accepted',
            adminPricePercentage: null,
            adminSuggestedPrice: null,
            adminDescription: '',
            rejectionReason: '',
            bookIds: uniqueBookIds,
        });

        const booksById = new Map(books.map((book) => [String(book._id), book]));
        const orderedBooks = uniqueBookIds.map((bookId) => booksById.get(String(bookId)));

        return res.status(status.CREATED).json({
            success: true,
            message: 'Admin book bundle created successfully',
            data: buildBundleResponse(createdBundle, orderedBooks),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getAllStudentBooksForAdmin = async (req, res) => {
  try {
    const { page, limit } = req.query;
    const bundledBookIds = await getBundledBookIdSet();
    const filter = buildBookFilter(req.query, Array.from(bundledBookIds));

    const total = await StudentBook.countDocuments(filter);

    let query = StudentBook.find(filter)
      .populate("userId", "fullName name email phone")
      .sort({ createdAt: -1 });

    let pagination = null;

    if (page && limit) {
      const pageNumber = Number(page);
      const limitNumber = Number(limit);
      const skip = (pageNumber - 1) * limitNumber;

      query = query.skip(skip).limit(limitNumber);

      pagination = {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber),
      };
    }

    const books = await query;

    return res.status(status.OK).json({
      success: true,
      data: books.map((book) => buildAdminBookListItem(book)),
      pagination,
      meta: {
        totalBooks: total,
        ...(await countBookStatusTotals(Array.from(bundledBookIds))),
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getStudentBookByIdForAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid student book id",
      });
    }

    const book = await StudentBook.findOne({
      _id: id,
      deletedAt: null,
    })
      .populate("userId", "fullName name email phone")
      .populate("universityId", "name")
      .populate("collegeId", "name")
      .populate({
        path: "branchId",
        select: "name departmentId",
        populate: {
          path: "departmentId",
          select: "name collegeId",
          populate: {
            path: "collegeId",
            select: "name universityId",
            populate: {
              path: "universityId",
              select: "name",
            },
          },
        },
      })
      .populate({
        path: "academicDistribution.branchId",
        select: "name departmentId",
        populate: {
          path: "departmentId",
          select: "name collegeId",
          populate: {
            path: "collegeId",
            select: "name universityId",
            populate: {
              path: "universityId",
              select: "name",
            },
          },
        },
      });

    if (!book) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Student book not found",
      });
    }

    const formattedAcademicDistribution = (book.academicDistribution || []).map(
      (item) => {
        const branch = item.branchId;

        return {
          branchId: branch?._id || item.branchId,
          branchName: branch?.name || item.branchName || "",
          departmentId: branch?.departmentId?._id || null,
          departmentName: branch?.departmentId?.name || "",
          collegeId: branch?.departmentId?.collegeId?._id || null,
          collegeName: branch?.departmentId?.collegeId?.name || "",
          universityId:
            branch?.departmentId?.collegeId?.universityId?._id || null,
          universityName:
            branch?.departmentId?.collegeId?.universityId?.name || "",
          semesters: item.semesters || [],
        };
      },
    );

    return res.status(status.OK).json({
      success: true,
      data: {
        _id: book._id,
        userId: book.userId?._id || book.userId,
        userName: book.userId?.fullName || book.userId?.name || "",
        userEmail: book.userId?.email || "",
        userPhone: book.userId?.phone || "",
        title: book.title,
        author: book.author,
        publisherName: book.publisherName,
        isbn: book.isbn,
        bookType: book.bookType,
        language: book.language,
        edition: book.edition,
        originalPrice: book.originalPrice,
        estimatedEarningPrice: book.estimatedEarningPrice,
        university: book.universityId
          ? { _id: book.universityId._id, name: book.universityId.name }
          : null,
        college: book.collegeId
          ? { _id: book.collegeId._id, name: book.collegeId.name }
          : null,
        branch: book.branchId
          ? {
              _id: book.branchId._id || book.branchId,
              name: book.branchId.name || "",
              department: book.branchId.departmentId
                ? {
                    _id:
                      book.branchId.departmentId._id ||
                      book.branchId.departmentId,
                    name: book.branchId.departmentId.name || "",
                  }
                : null,
            }
          : null,
        quantity: book.quantity,
        description: book.description,
        images: Array.isArray(book.images)
          ? book.images.map((img) => getImagekitUrl(img))
          : [],
        userBookStatus: book.userBookStatus,
        adminStatus: book.adminStatus,
        adminPricePercentage: book.adminPricePercentage,
        adminSuggestedPrice: book.adminSuggestedPrice,
        adminDescription: book.adminDescription,
        rejectionReason: book.rejectionReason,
        saleStatus: book.saleStatus,
        academicDistribution: formattedAcademicDistribution,
        createdAt: book.createdAt,
        updatedAt: book.updatedAt,
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.reviewStudentBook = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      adminStatus,
      adminPricePercentage,
      adminSuggestedPrice,
      adminDescription,
      rejectionReason,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid student book id",
      });
    }

    const studentBook = await StudentBook.findOne({
      _id: id,
      deletedAt: null,
    });

    if (!studentBook) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Student book not found",
      });
    }

    if (studentBook.userBookStatus === "not_sell") {
      return res.status(status.BadRequest).json({
        success: false,
        message:
          "Cannot review this book because the student has marked it as not for sale",
      });
    }

    const updateData = {
      adminStatus,
      adminDescription: adminDescription || "",
      rejectionReason: rejectionReason || "",
    };

    if (adminStatus === "accepted") {
      updateData.userBookStatus = "sold";
      updateData.rejectionReason = "";

      if (
        adminPricePercentage !== undefined &&
        adminPricePercentage !== null &&
        adminPricePercentage !== ""
      ) {
        updateData.adminPricePercentage = Number(adminPricePercentage);
      }

      if (
        adminSuggestedPrice !== undefined &&
        adminSuggestedPrice !== null &&
        adminSuggestedPrice !== ""
      ) {
        updateData.adminSuggestedPrice = Number(adminSuggestedPrice);
      } else if (
        updateData.adminPricePercentage !== undefined &&
        studentBook.originalPrice !== undefined &&
        studentBook.originalPrice !== null
      ) {
        updateData.adminSuggestedPrice =
          (Number(studentBook.originalPrice) *
            Number(updateData.adminPricePercentage)) /
          100;
      }
    }

    if (adminStatus === "rejected") {
      updateData.userBookStatus = "rejected";
      updateData.adminPricePercentage = null;
      updateData.adminSuggestedPrice = null;
    }

    const updatedBook = await StudentBook.findByIdAndUpdate(id, updateData, {
      returnDocument: "after",
      runValidators: true,
    }).populate("userId", "fullName name email phone");

    // 🔔 Notify the student about the review decision
    try {
      const studentUserId = updatedBook.userId?._id || updatedBook.userId;
      if (studentUserId) {
        const isAccepted = adminStatus === "accepted";
        const notifTitle = isAccepted
          ? `Your sell book has been approved!`
          : `Your sell book was not accepted`;
        
        let notifMessage = isAccepted
          ? `Great news! Your book "${updatedBook.title}" has been approved by admin${updatedBook.adminSuggestedPrice ? ` at ₹${updatedBook.adminSuggestedPrice}` : ""}.`
          : `Your book "${updatedBook.title}" was not accepted.`;

        if (isAccepted && updatedBook.adminDescription) {
          notifMessage += ` Notes: ${updatedBook.adminDescription}`;
        } else if (!isAccepted && (updatedBook.rejectionReason || updatedBook.adminDescription)) {
          const reason = updatedBook.rejectionReason || updatedBook.adminDescription;
          notifMessage += ` Reason: ${reason}`;
        }

        const notif = new Notification({
          type: "order_status_change",
          target: "student",
          studentId: studentUserId,
          title: notifTitle,
          message: notifMessage,
        });
        await notif.save();
        console.log("✅ Student sell book review notification sent:", notif._id);
      }
    } catch (notifErr) {
      console.error("❌ Failed to send student review notification:", notifErr);
    }

    return res.status(status.OK).json({
      success: true,
      message: `Student book ${adminStatus} successfully`,
      data: {
        _id: updatedBook._id,
        userId: updatedBook.userId?._id || updatedBook.userId,
        userName:
          updatedBook.userId?.fullName || updatedBook.userId?.name || "",
        title: updatedBook.title,
        author: updatedBook.author,
        publisherName: updatedBook.publisherName,
        images: Array.isArray(updatedBook.images)
          ? updatedBook.images.map((img) => getImagekitUrl(img))
          : [],
        userBookStatus: updatedBook.userBookStatus,
        adminStatus: updatedBook.adminStatus,
        adminPricePercentage: updatedBook.adminPricePercentage,
        adminSuggestedPrice: updatedBook.adminSuggestedPrice,
        adminDescription: updatedBook.adminDescription,
        rejectionReason: updatedBook.rejectionReason,
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAllStudentBookBundlesForAdmin = async (req, res) => {
  try {
    const { page, limit } = req.query;
    const filter = buildBundleFilter(req.query);

    const total = await StudentBookBundle.countDocuments(filter);

    let query = StudentBookBundle.find(filter)
      .populate("userId", "fullName name email phone")
      .sort({ createdAt: -1 });

    let pagination = null;

    if (page && limit) {
      const pageNumber = Number(page);
      const limitNumber = Number(limit);
      const skip = (pageNumber - 1) * limitNumber;

      query = query.skip(skip).limit(limitNumber);

      pagination = {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber),
      };
    }

    const bundles = await query;
    const bundleList = [];

    for (const bundle of bundles) {
      const books = await loadBundleBooks(bundle);
      bundleList.push({ itemType: 'bundle', ...buildBundleResponse(bundle, books) });
    }

    return res.status(status.OK).json({
      success: true,
      data: bundleList,
      pagination,
      meta: {
        totalBundles: total,
        pendingBundles: await StudentBookBundle.countDocuments({
          deletedAt: null,
          adminStatus: "pending",
        }),
        acceptedBundles: await StudentBookBundle.countDocuments({
          deletedAt: null,
          adminStatus: "accepted",
        }),
        rejectedBundles: await StudentBookBundle.countDocuments({
          deletedAt: null,
          adminStatus: "rejected",
        }),
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAdminStudentInventory = async (req, res) => {
  try {
    const itemType = normalizeAdminItemType(req.query.itemType);

    if (!itemType) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "itemType must be either book, bundle, or all",
      });
    }

    if (itemType === "book") {
      return exports.getAllStudentBooksForAdmin(req, res);
    }

    if (itemType === "bundle") {
      return exports.getAllStudentBookBundlesForAdmin(req, res);
    }

    const { page, limit } = req.query;
    const bundledBookIds = await getBundledBookIdSet();

    const bookFilter = buildBookFilter(req.query, Array.from(bundledBookIds));
    const bundleFilter = buildBundleFilter(req.query);

    const [books, bundles] = await Promise.all([
      StudentBook.find(bookFilter)
        .populate("userId", "fullName name email phone")
        .sort({ createdAt: -1 }),
      StudentBookBundle.find(bundleFilter)
        .populate("userId", "fullName name email phone")
        .sort({ createdAt: -1 }),
    ]);

    const resolvedBundles = [];
    for (const bundle of bundles) {
      const bundleBooks = await loadBundleBooks(bundle);
      resolvedBundles.push({ itemType: 'bundle', ...buildBundleResponse(bundle, bundleBooks) });
    }

    const combinedItems = [
      ...books.map((book) => buildAdminBookListItem(book)),
      ...resolvedBundles,
    ].sort(
      (first, second) => new Date(second.createdAt) - new Date(first.createdAt),
    );

    let pagination = null;
    let data = combinedItems;

    if (page && limit) {
      const paginated = paginateItems(combinedItems, page, limit);
      data = paginated.items;
      pagination = paginated.pagination;
    }

    return res.status(status.OK).json({
      success: true,
      data,
      pagination,
      meta: {
        totalBooks: books.length,
        totalBundles: bundles.length,
        ...(await countBookStatusTotals(Array.from(bundledBookIds))),
        pendingBundles: await StudentBookBundle.countDocuments({
          deletedAt: null,
          adminStatus: "pending",
        }),
        acceptedBundles: await StudentBookBundle.countDocuments({
          deletedAt: null,
          adminStatus: "accepted",
        }),
        rejectedBundles: await StudentBookBundle.countDocuments({
          deletedAt: null,
          adminStatus: "rejected",
        }),
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getStudentBookBundleByIdForAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid bundle id",
      });
    }

    const bundle = await StudentBookBundle.findOne({
      _id: id,
      deletedAt: null,
    }).populate("userId", "fullName name email phone");

    if (!bundle) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Student book bundle not found",
      });
    }

    const books = await loadBundleBooks(bundle);

    return res.status(status.OK).json({
      success: true,
      data: buildBundleResponse(bundle, books),
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.reviewStudentBookBundle = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      adminStatus,
      adminPricePercentage,
      adminSuggestedPrice,
      adminDescription,
      rejectionReason,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid bundle id",
      });
    }

    const bundle = await StudentBookBundle.findOne({
      _id: id,
      deletedAt: null,
    }).populate({
      path: "bookIds",
      match: { deletedAt: null },
    });

    if (!bundle) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Student book bundle not found",
      });
    }

    if (bundle.userBookStatus === "not_sell") {
      return res.status(status.BadRequest).json({
        success: false,
        message:
          "Cannot review this bundle because the student has marked it as not for sale",
      });
    }

    const totalOriginalPrice = (bundle.bookIds || []).reduce(
      (sum, book) =>
        sum + Number(book.originalPrice || 0) * Number(book.quantity || 0),
      0,
    );

    const updateData = {
      adminStatus,
      adminDescription: adminDescription || "",
      rejectionReason: rejectionReason || "",
    };

    if (adminStatus === "accepted") {
      updateData.userBookStatus = "sold";
      updateData.rejectionReason = "";

      if (
        adminPricePercentage !== undefined &&
        adminPricePercentage !== null &&
        adminPricePercentage !== ""
      ) {
        updateData.adminPricePercentage = Number(adminPricePercentage);
      }

      if (
        adminSuggestedPrice !== undefined &&
        adminSuggestedPrice !== null &&
        adminSuggestedPrice !== ""
      ) {
        updateData.adminSuggestedPrice = Number(adminSuggestedPrice);
      } else if (
        updateData.adminPricePercentage !== undefined &&
        totalOriginalPrice !== undefined &&
        totalOriginalPrice !== null
      ) {
        updateData.adminSuggestedPrice =
          (Number(totalOriginalPrice) *
            Number(updateData.adminPricePercentage)) /
          100;
      }
    }

    if (adminStatus === "rejected") {
      updateData.userBookStatus = "rejected";
      updateData.adminPricePercentage = null;
      updateData.adminSuggestedPrice = null;
    }

    const updatedBundle = await StudentBookBundle.findByIdAndUpdate(
      id,
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      },
    )
      .populate("userId", "fullName name email phone")
      .populate({
        path: "bookIds",
        match: { deletedAt: null },
        populate: [
          {
            path: "universityId",
            select: "name",
          },
          {
            path: "collegeId",
            select: "name",
          },
          {
            path: "branchId",
            select: "name departmentId",
            populate: {
              path: "departmentId",
              select: "name",
            },
          },
        ],
      });

    // Also update individual books in the bundle to keep them in sync
    if (bundle.bookIds && bundle.bookIds.length > 0) {
      await StudentBook.updateMany(
        { _id: { $in: bundle.bookIds.map((b) => b._id || b) } },
        {
          userBookStatus: updateData.userBookStatus,
          adminStatus: updateData.adminStatus,
          adminDescription: updateData.adminDescription,
          rejectionReason: updateData.rejectionReason,
        },
      );
    }

    // 🔔 Notify the student about the review decision
    try {
      const studentUserId = updatedBundle.userId?._id || updatedBundle.userId;
      if (studentUserId) {
        const isAccepted = adminStatus === "accepted";
        const notifTitle = isAccepted
          ? `Your sell book bundle has been approved!`
          : `Your sell book bundle was not accepted`;
        
        let notifMessage = isAccepted
          ? `Great news! Your bundle "${updatedBundle.title || "Untitled Bundle"}" has been approved by admin${updatedBundle.adminSuggestedPrice ? ` at ₹${updatedBundle.adminSuggestedPrice}` : ""}.`
          : `Your bundle "${updatedBundle.title || "Untitled Bundle"}" was not accepted.`;

        if (isAccepted && updatedBundle.adminDescription) {
          notifMessage += ` Notes: ${updatedBundle.adminDescription}`;
        } else if (!isAccepted && (updatedBundle.rejectionReason || updatedBundle.adminDescription)) {
          const reason = updatedBundle.rejectionReason || updatedBundle.adminDescription;
          notifMessage += ` Reason: ${reason}`;
        }

        const notif = new Notification({
          type: "order_status_change",
          target: "student",
          studentId: studentUserId,
          title: notifTitle,
          message: notifMessage,
        });
        await notif.save();
        console.log("✅ Student sell book bundle review notification sent:", notif._id);
      }
    } catch (notifErr) {
      console.error("❌ Failed to send student bundle review notification:", notifErr);
    }

    return res.status(status.OK).json({
      success: true,
      message: `Student book bundle ${adminStatus} successfully`,
      data: buildBundleResponse(updatedBundle, updatedBundle.bookIds || []),
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.reviewAdminStudentInventoryItem = async (req, res) => {
  try {
    const { itemType, id } = req.params;
    const normalizedItemType = normalizeAdminItemType(itemType);

    if (normalizedItemType !== "book" && normalizedItemType !== "bundle") {
      return res.status(status.BadRequest).json({
        success: false,
        message: "itemType must be either book or bundle",
      });
    }

    if (normalizedItemType === "book") {
      return exports.reviewStudentBook(req, res);
    }

    return exports.reviewStudentBookBundle(req, res);
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.deleteStudentBookBundleForAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(status.BadRequest).json({ success: false, message: "Valid id is required" });
    }

    const bundle = await StudentBookBundle.findOne({ _id: id, deletedAt: null });
    
    if (!bundle) {
      return res.status(status.NotFound).json({ success: false, message: "Bundle not found" });
    }

    bundle.deletedAt = new Date();
    await bundle.save();

    return res.status(status.OK).json({ success: true, message: "Bundle deleted successfully" });
  } catch (error) {
    return res.status(status.InternalServerError).json({ success: false, message: error.message });
  }
};
