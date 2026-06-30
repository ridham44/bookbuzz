const mongoose = require("mongoose");
const Notification = require("../models/notification.model");
const status = require("../utils/statusCodes");

// ==========================================
// ADMIN NOTIFICATION FLOW
// ==========================================

/**
 * Get all notifications for admin
 */
exports.getAdminNotifications = async (req, res) => {
  try {
    const { isRead, page = 1, limit = 20, type } = req.query;

    const filter = {
      target: "admin",
      deletedAt: null,
    };

    if (typeof isRead !== "undefined") {
      if (isRead === "true") { 
        filter.$or = [{ isRead: true }, { readBy: req.user.id }];
      } else {
        filter.isRead = false;
        filter.readBy = { $ne: req.user.id };
      }
    }

    if (type) {
      filter.type = type;
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    const skip = (pageNumber - 1) * limitNumber;

    const total = await Notification.countDocuments(filter);
    const notifications = await Notification.find(filter)
      .populate("studentId", "fullName email phone profileImage")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber);

    return res.status(status.OK).json({
      success: true,
      message: "Admin notifications fetched successfully",
      data: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber),
        notifications,
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Mark a single admin notification as read or unread
 */
exports.markAdminNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { isRead } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOne({
      _id: id,
      target: "admin",
      deletedAt: null,
    });

    if (!notification) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Notification not found",
      });
    }

    const shouldMarkRead = typeof isRead !== "undefined" ? isRead : true;

    if (shouldMarkRead) {
      notification.isRead = true;
      if (!notification.readBy.includes(req.user.id)) {
        notification.readBy.push(req.user.id);
      }
    } else {
      notification.readBy = notification.readBy.filter(
        (adminId) => adminId.toString() !== req.user.id.toString(),
      );
      if (notification.readBy.length === 0) {
        notification.isRead = false;
      }
    }
    await notification.save();

    return res.status(status.OK).json({
      success: true,
      message: `Notification marked as ${shouldMarkRead ? "read" : "unread"} successfully`,
      data: notification,
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Mark all admin notifications as read
 */
exports.markAllAdminNotificationsRead = async (req, res) => {
  try {
    const adminId = req.user.id;
    const type = req.body.type || req.query.type;

    // Find all unread notifications for admin, optionally filtered by type
    const findQuery = {
      target: "admin",
      deletedAt: null,
      isRead: false,
      readBy: { $ne: adminId },
    };

    if (type) {
      findQuery.type = type;
    }

    const unreadNotifications = await Notification.find(findQuery);

    if (unreadNotifications.length === 0) {
      return res.status(status.OK).json({
        success: true,
        message: "All specified notifications are already marked as read",
      });
    }

    const bulkOps = unreadNotifications.map((notification) => {
      const updateObj = { isRead: true };
      if (!notification.readBy.includes(adminId)) {
        updateObj.$push = { readBy: adminId };
      }
      return {
        updateOne: {
          filter: { _id: notification._id },
          update: updateObj,
        },
      };
    });

    if (bulkOps.length > 0) {
      await Notification.bulkWrite(bulkOps);
    }

    return res.status(status.OK).json({
      success: true,
      message: "Admin notifications marked as read successfully",
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Delete a single admin notification (soft delete)
 */
exports.deleteAdminNotification = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, target: "admin", deletedAt: null },
      { deletedAt: new Date() },
      { new: true },
    );

    if (!notification) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Notification not found or already deleted",
      });
    }

    return res.status(status.OK).json({
      success: true,
      message: "Notification deleted successfully",
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Delete all notifications for admin (soft delete)
 */
exports.deleteAllAdminNotifications = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { target: "admin", deletedAt: null },
      { deletedAt: new Date() },
    );

    return res.status(status.OK).json({
      success: true,
      message: "All admin notifications deleted successfully",
      deletedCount: result.modifiedCount,
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// STUDENT/USER NOTIFICATION FLOW
// ==========================================

/**
 * Get notifications for logged-in student
 */
exports.getStudentNotifications = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { isRead, page = 1, limit = 20, type } = req.query;

    const filter = {
      target: "student",
      studentId: studentId,
      deletedAt: null,
    };

    if (typeof isRead !== "undefined") {
      filter.isRead = isRead === "true";
    }

    if (type) {
      filter.type = type;
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    const skip = (pageNumber - 1) * limitNumber;

    const total = await Notification.countDocuments(filter);
    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber);

    return res.status(status.OK).json({
      success: true,
      message: "Student notifications fetched successfully",
      data: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber),
        notifications,
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Mark a single student notification as read
 */
exports.markStudentNotificationRead = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, studentId: studentId, target: "student", deletedAt: null },
      { isRead: true },
      { new: true },
    );

    if (!notification) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.status(status.OK).json({
      success: true,
      message: "Notification marked as read successfully",
      data: notification,
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Mark all notifications for the logged-in student as read
 */
exports.markAllStudentNotificationsRead = async (req, res) => {
  try {
    const studentId = req.user.id;

    await Notification.updateMany(
      {
        studentId: studentId,
        target: "student",
        isRead: false,
        deletedAt: null,
      },
      { isRead: true },
    );

    return res.status(status.OK).json({
      success: true,
      message: "All student notifications marked as read successfully",
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Delete a student's notification (soft delete)
 */
exports.deleteStudentNotification = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, studentId: studentId, target: "student", deletedAt: null },
      { deletedAt: new Date() },
      { new: true },
    );

    if (!notification) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Notification not found or already deleted",
      });
    }

    return res.status(status.OK).json({
      success: true,
      message: "Notification deleted successfully",
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};
