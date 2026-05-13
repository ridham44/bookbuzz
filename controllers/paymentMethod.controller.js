const PaymentMethod = require('../models/paymentMethod.model');
const Student = require('../models/student.model');
const status = require('../utils/statusCodes');

// Format payment method response
const formatPaymentMethodResponse = (paymentMethod) => {
    const pm = paymentMethod.toObject ? paymentMethod.toObject() : paymentMethod;
    return {
        _id: pm._id,
        studentId: pm.studentId,
        // Bank Details
        bankName: pm.bankName || '',
        accountHolderName: pm.accountHolderName || '',
        accountNumber: pm.accountNumber ? `****${pm.accountNumber.slice(-4)}` : '', // Mask account number
        ifscCode: pm.ifscCode || '',
        accountType: pm.accountType || '',
        bankVerified: pm.bankVerified || false,
        bankVerifiedAt: pm.bankVerifiedAt || null,
        // UPI Details
        upiId: pm.upiId || '',
        upiVerified: pm.upiVerified || false,
        upiVerifiedAt: pm.upiVerifiedAt || null,
        // Preferences
        preferredPaymentMethod: pm.preferredPaymentMethod || 'none',
        isActive: pm.isActive || false,
        // Additional
        panNumber: pm.panNumber ? `${pm.panNumber.slice(0, 2)}****${pm.panNumber.slice(-2)}` : '', // Mask PAN
        documentType: pm.documentType || 'none',
        notes: pm.notes || '',
        createdAt: pm.createdAt,
        updatedAt: pm.updatedAt,
    };
};

// Add Bank Details
exports.addBankDetails = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { bankName, accountHolderName, accountNumber, ifscCode, accountType, panNumber, notes } = req.body;

        const student = await Student.findById(studentId);
        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
            });
        }

        let paymentMethod = await PaymentMethod.findOne({ studentId, deletedAt: null });

        if (!paymentMethod) {
            paymentMethod = new PaymentMethod({ studentId });
        }

        paymentMethod.bankName = bankName;
        paymentMethod.accountHolderName = accountHolderName;
        paymentMethod.accountNumber = accountNumber;
        paymentMethod.ifscCode = ifscCode.toUpperCase();
        paymentMethod.accountType = accountType;
        paymentMethod.panNumber = panNumber ? panNumber.toUpperCase() : '';
        paymentMethod.notes = notes || '';
        paymentMethod.bankVerified = false;

        await paymentMethod.save();

        return res.status(status.CREATED).json({
            success: true,
            message: 'Bank details added successfully',
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Update Bank Details
exports.updateBankDetails = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { bankName, accountHolderName, accountNumber, ifscCode, accountType, panNumber, notes } = req.body;

        let paymentMethod = await PaymentMethod.findOne({ studentId, deletedAt: null });

        if (!paymentMethod) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Payment method not found. Please add bank details first.',
            });
        }

        if (bankName) paymentMethod.bankName = bankName;
        if (accountHolderName) paymentMethod.accountHolderName = accountHolderName;
        if (accountNumber) paymentMethod.accountNumber = accountNumber;
        if (ifscCode) paymentMethod.ifscCode = ifscCode.toUpperCase();
        if (accountType) paymentMethod.accountType = accountType;
        if (panNumber) paymentMethod.panNumber = panNumber.toUpperCase();
        if (notes) paymentMethod.notes = notes;

        // Reset verification if details changed
        paymentMethod.bankVerified = false;
        paymentMethod.bankVerifiedAt = null;

        await paymentMethod.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Bank details updated successfully',
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Add UPI ID
exports.addUPIId = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { upiId } = req.body;

        const student = await Student.findById(studentId);
        if (!student) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Student not found',
            });
        }

        let paymentMethod = await PaymentMethod.findOne({ studentId, deletedAt: null });

        if (!paymentMethod) {
            paymentMethod = new PaymentMethod({ studentId });
        }

        paymentMethod.upiId = upiId.toLowerCase();
        paymentMethod.upiVerified = false;

        await paymentMethod.save();

        return res.status(status.CREATED).json({
            success: true,
            message: 'UPI ID added successfully',
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Update UPI ID
exports.updateUPIId = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { upiId } = req.body;

        let paymentMethod = await PaymentMethod.findOne({ studentId, deletedAt: null });

        if (!paymentMethod) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Payment method not found. Please add UPI ID first.',
            });
        }

        paymentMethod.upiId = upiId.toLowerCase();
        paymentMethod.upiVerified = false;
        paymentMethod.upiVerifiedAt = null;

        await paymentMethod.save();

        return res.status(status.OK).json({
            success: true,
            message: 'UPI ID updated successfully',
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Get Payment Method Details
exports.getPaymentMethods = async (req, res) => {
    try {
        const studentId = req.user.id;

        const paymentMethod = await PaymentMethod.findOne({ studentId, deletedAt: null });

        if (!paymentMethod) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Payment method not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Set Preferred Payment Method
exports.setPreferredPaymentMethod = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { preferredPaymentMethod } = req.body;

        let paymentMethod = await PaymentMethod.findOne({ studentId, deletedAt: null });

        if (!paymentMethod) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Payment method not found',
            });
        }

        // Verify that the selected payment method exists
        if (preferredPaymentMethod === 'bank' && !paymentMethod.bankName) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'Bank details not added yet',
            });
        }

        if (preferredPaymentMethod === 'upi' && !paymentMethod.upiId) {
            return res.status(status.BadRequest).json({
                success: false,
                message: 'UPI ID not added yet',
            });
        }

        paymentMethod.preferredPaymentMethod = preferredPaymentMethod;
        paymentMethod.isActive = preferredPaymentMethod !== 'none';

        await paymentMethod.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Preferred payment method set successfully',
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Verify Bank Details (Admin)
exports.verifyBankDetails = async (req, res) => {
    try {
        const { paymentMethodId } = req.params;
        const { verified } = req.body;

        const paymentMethod = await PaymentMethod.findById(paymentMethodId);

        if (!paymentMethod) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Payment method not found',
            });
        }

        paymentMethod.bankVerified = verified;
        if (verified) {
            paymentMethod.bankVerifiedAt = new Date();
        }

        await paymentMethod.save();

        return res.status(status.OK).json({
            success: true,
            message: `Bank details ${verified ? 'verified' : 'unverified'} successfully`,
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Verify UPI (Admin)
exports.verifyUPI = async (req, res) => {
    try {
        const { paymentMethodId } = req.params;
        const { verified } = req.body;

        const paymentMethod = await PaymentMethod.findById(paymentMethodId);

        if (!paymentMethod) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Payment method not found',
            });
        }

        paymentMethod.upiVerified = verified;
        if (verified) {
            paymentMethod.upiVerifiedAt = new Date();
        }

        await paymentMethod.save();

        return res.status(status.OK).json({
            success: true,
            message: `UPI ${verified ? 'verified' : 'unverified'} successfully`,
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Delete Bank Details
exports.deleteBankDetails = async (req, res) => {
    try {
        const studentId = req.user.id;

        const paymentMethod = await PaymentMethod.findOne({ studentId, deletedAt: null });

        if (!paymentMethod) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Payment method not found',
            });
        }

        paymentMethod.bankName = '';
        paymentMethod.accountHolderName = '';
        paymentMethod.accountNumber = '';
        paymentMethod.ifscCode = '';
        paymentMethod.accountType = '';
        paymentMethod.bankVerified = false;
        paymentMethod.bankVerifiedAt = null;
        paymentMethod.panNumber = '';

        // If bank was preferred, reset preference
        if (paymentMethod.preferredPaymentMethod === 'bank') {
            paymentMethod.preferredPaymentMethod = 'none';
            paymentMethod.isActive = false;
        }

        await paymentMethod.save();

        return res.status(status.OK).json({
            success: true,
            message: 'Bank details deleted successfully',
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Delete UPI
exports.deleteUPI = async (req, res) => {
    try {
        const studentId = req.user.id;

        const paymentMethod = await PaymentMethod.findOne({ studentId, deletedAt: null });

        if (!paymentMethod) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Payment method not found',
            });
        }

        paymentMethod.upiId = '';
        paymentMethod.upiVerified = false;
        paymentMethod.upiVerifiedAt = null;

        // If UPI was preferred, reset preference
        if (paymentMethod.preferredPaymentMethod === 'upi') {
            paymentMethod.preferredPaymentMethod = 'none';
            paymentMethod.isActive = false;
        }

        await paymentMethod.save();

        return res.status(status.OK).json({
            success: true,
            message: 'UPI deleted successfully',
            data: formatPaymentMethodResponse(paymentMethod),
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

// Get All Payment Methods (Admin)
exports.getAllPaymentMethods = async (req, res) => {
    try {
        const { page = 1, limit = 10, verified, search } = req.query;
        const skip = (Number(page) - 1) * Number(limit);

        let query = { deletedAt: null };

        if (verified === 'true') {
            query.$or = [{ bankVerified: true }, { upiVerified: true }];
        } else if (verified === 'false') {
            query.$or = [{ bankVerified: false }, { upiVerified: false }];
        }

        if (search) {
            query.$or = [
                { 'accountHolderName': { $regex: search, $options: 'i' } },
                { 'upiId': { $regex: search, $options: 'i' } },
                { 'bankName': { $regex: search, $options: 'i' } },
            ];
        }

        const total = await PaymentMethod.countDocuments(query);
        const paymentMethods = await PaymentMethod.find(query)
            .populate('studentId', 'fullName email phone')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(Number(limit));

        const data = paymentMethods.map((pm) => formatPaymentMethodResponse(pm));

        return res.status(status.OK).json({
            success: true,
            data,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                totalPages: Math.ceil(total / Number(limit)),
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
