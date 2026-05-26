const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const authorize = require("../middleware/authorize.middleware");
const adminController = require("../controllers/admin.controller");
const tradeOrderController = require("../controllers/tradeOrder.controller");
const paymentMethodController = require("../controllers/paymentMethod.controller");
const notificationController = require("../controllers/notification.controller");
const {
  registerValidation,
  loginValidation,
  changePasswordValidation,
} = require("../validation/admin.validation");

router.get("/logs", adminController.getLogLoginList);
router.post("/register", registerValidation, adminController.register);
router.post("/login", loginValidation, adminController.login);
router.post(
  "/change-password",
  auth,
  changePasswordValidation,
  adminController.changePassword,
);
router.post("/logout", auth, adminController.logout);

router.get("/orders", auth, authorize("admin"), adminController.getOrders);
router.get(
  "/orders/:id",
  auth,
  authorize("admin"),
  adminController.getOrderById,
);
router.patch(
  "/orders/:id/exchange-status",
  auth,
  authorize("admin"),
  adminController.updateOrderExchangeStatus,
);

router.get(
  "/students/:studentId/orders",
  auth,
  authorize("admin"),
  adminController.getStudentOrderHistory,
);
router.get(
  "/students/:studentId/cart",
  auth,
  authorize("admin"),
  adminController.getStudentCartData,
);
router.get(
  "/students/:studentId/selling-history",
  auth,
  authorize("admin"),
  adminController.getStudentSellingHistory,
);
router.get(
  "/students/:studentId/saved-books",
  auth,
  authorize("admin"),
  adminController.getStudentSavedBooks,
);

// Shipping Management (Admin)
router.post(
  "/orders/:orderId/shipping/initiate",
  auth,
  authorize("admin"),
  tradeOrderController.initiateShipping,
);
router.patch(
  "/orders/:orderId/shipping/status",
  auth,
  authorize("admin"),
  tradeOrderController.updateShippingStatus,
);
router.get(
  "/orders/:orderId/shipping/track",
  auth,
  authorize("admin"),
  tradeOrderController.getShippingTrackingAdmin,
);
router.get(
  "/orders/shipping/all",
  auth,
  authorize("admin"),
  tradeOrderController.getAllOrdersWithShipping,
);

// Payment Method Management (Admin)
router.get(
  "/payment-methods",
  auth,
  authorize("admin"),
  paymentMethodController.getAllPaymentMethods,
);
router.patch(
  "/payment-methods/:paymentMethodId/verify-bank",
  auth,
  authorize("admin"),
  paymentMethodController.verifyBankDetails,
);
router.patch(
  "/payment-methods/:paymentMethodId/verify-upi",
  auth,
  authorize("admin"),
  paymentMethodController.verifyUPI,
);

// Notification Management (Admin)
router.get(
  "/notifications",
  auth,
  authorize("admin", "user"),
  notificationController.getAdminNotifications,
);
router.patch(
  "/notifications/read-all",
  auth,
  authorize("admin", "user"),
  notificationController.markAllAdminNotificationsRead,
);
router.patch(
  "/notifications/:id/read",
  auth,
  authorize("admin", "user"),
  notificationController.markAdminNotificationRead,
);
router.delete(
  "/notifications/clear-all",
  auth,
  authorize("admin"),
  notificationController.deleteAllAdminNotifications,
);
router.delete(
  "/notifications/:id",
  auth,
  authorize("admin"),
  notificationController.deleteAdminNotification,
);

module.exports = router;
