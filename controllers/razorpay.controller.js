const crypto = require("crypto");
const Razorpay = require("razorpay");

const TradeOrder = require("../models/tradeOrder.model");
const Student = require("../models/student.model");
const Notification = require("../models/notification.model");
const status = require("../utils/statusCodes");

const getRazorpayClient = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured");
  }

  return {
    keyId,
    client: new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    }),
  };
};

const buildRazorpayPayload = (orderDoc, razorpayOrder, keyId) => ({
  keyId,
  tradeOrderId: orderDoc.tradeOrderId,
  tradeOrderMongoId: orderDoc._id,
  razorpayOrderId: razorpayOrder.id,
  amount: Number(orderDoc.payableAmount || 0),
  amountInPaise: Number(razorpayOrder.amount || 0),
  currency: razorpayOrder.currency || "INR",
  receipt: razorpayOrder.receipt || orderDoc.tradeOrderId,
  notes: razorpayOrder.notes || {},
});

exports.createRazorpayOrder = async (req, res) => {
  try {
    const { tradeOrderId } = req.params;
    const studentId = req.user.id;

    const order = await TradeOrder.findOne({
      tradeOrderId,
      studentId,
      deletedAt: null,
    });

    if (!order) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Order not found",
      });
    }

    const payableAmount = Number(order.payableAmount || 0);

    if (!Number.isFinite(payableAmount) || payableAmount <= 0) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "No payment is required for this order",
      });
    }

    if (order.paymentStatus === "paid") {
      return res.status(status.Conflict).json({
        success: false,
        message: "This order has already been paid",
        data: {
          tradeOrderId: order.tradeOrderId,
          paymentStatus: order.paymentStatus,
          razorpayOrderId: order.razorpayOrderId || "",
          razorpayPaymentId: order.razorpayPaymentId || "",
        },
      });
    }

    const { client, keyId } = getRazorpayClient();
    const amountInPaise = Math.round(payableAmount * 100);

    const razorpayOrder = await client.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: order.tradeOrderId,
      payment_capture: 1,
      notes: {
        tradeOrderId: order.tradeOrderId,
        tradeOrderMongoId: String(order._id),
        studentId: String(studentId),
      },
    });

    order.paymentMethod = "razorpay";
    order.paymentStatus = "pending";
    order.paymentAmount = payableAmount;
    order.razorpayOrderId = razorpayOrder.id;
    order.razorpayPaymentId = "";
    order.razorpaySignature = "";
    await order.save();

    return res.status(status.OK).json({
      success: true,
      message: "Razorpay order created successfully",
      data: buildRazorpayPayload(order, razorpayOrder, keyId),
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.verifyRazorpayPayment = async (req, res) => {
  try {
    const { tradeOrderId } = req.params;
    const studentId = req.user.id;
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      req.body || {};

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(status.BadRequest).json({
        success: false,
        message:
          "razorpayOrderId, razorpayPaymentId and razorpaySignature are required",
      });
    }

    const order = await TradeOrder.findOne({
      tradeOrderId,
      studentId,
      deletedAt: null,
    });

    if (!order) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.razorpayOrderId && order.razorpayOrderId !== razorpayOrderId) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Razorpay order id does not match this trade order",
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      return res.status(status.InternalServerError).json({
        success: false,
        message: "Razorpay credentials are not configured",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (expectedSignature !== razorpaySignature) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid Razorpay signature",
      });
    }

    order.paymentMethod = "razorpay";
    order.paymentStatus = "paid";
    order.paymentAmount = Number(order.payableAmount || 0);
    order.razorpayOrderId = razorpayOrderId;
    order.razorpayPaymentId = razorpayPaymentId;
    order.razorpaySignature = razorpaySignature;
    order.paymentCapturedAt = new Date();
    await order.save();

    // 🔔 Fire admin notification for new order (post-save hook broadcasts via Socket.io)
    try {
      const student = await Student.findById(studentId).select('fullName email').lean();
      const studentName = student?.fullName || student?.email || 'A student';
      const bookTitles = order.buyItems.map(i => i.title).join(', ');
      const shortBooks = bookTitles.length > 60 ? bookTitles.slice(0, 57) + '...' : bookTitles;

      await Notification.create({
        type: 'new_order',
        target: 'admin',
        studentId,
        title: `New Order Placed`,
        message: `${studentName} placed an order for ${shortBooks} — ₹${order.payableAmount.toFixed(2)}`,
      });
    } catch (notifErr) {
      console.error('Failed to create order notification:', notifErr.message);
    }

    return res.status(status.OK).json({
      success: true,
      message: "Payment verified successfully",
      data: {
        tradeOrderId: order.tradeOrderId,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        razorpayOrderId: order.razorpayOrderId,
        razorpayPaymentId: order.razorpayPaymentId,
        paymentCapturedAt: order.paymentCapturedAt,
        payableAmount: order.payableAmount,
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};
