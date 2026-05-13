const status = require('../utils/statusCodes');

const isValidIFSC = (ifsc) => /^[A-Z0-9]{11}$/.test(ifsc);
const isValidAccountNumber = (accNumber) => /^[0-9]{9,18}$/.test(accNumber);
const isValidUPI = (upi) => /^[a-zA-Z0-9._-]+@[a-zA-Z]{3,}$/.test(upi.toLowerCase());
const isValidPAN = (pan) => /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan.toUpperCase());

exports.addBankDetailsValidation = (req, res, next) => {
    const { bankName, accountHolderName, accountNumber, ifscCode, accountType } = req.body;

    if (!bankName || !accountHolderName || !accountNumber || !ifscCode || !accountType) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'All bank details are required: bankName, accountHolderName, accountNumber, ifscCode, accountType',
        });
    }

    if (!/^[a-zA-Z\s]{3,}$/.test(bankName.trim())) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Bank name must be valid (minimum 3 characters)',
        });
    }

    if (!/^[a-zA-Z\s]{3,}$/.test(accountHolderName.trim())) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Account holder name must be valid (minimum 3 characters)',
        });
    }

    if (!isValidAccountNumber(accountNumber)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Account number must be 9-18 digits',
        });
    }

    if (!isValidIFSC(ifscCode.toUpperCase())) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid IFSC code (must be 11 alphanumeric characters)',
        });
    }

    if (!['savings', 'current'].includes(accountType)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Account type must be either "savings" or "current"',
        });
    }

    next();
};

exports.updateBankDetailsValidation = (req, res, next) => {
    const { bankName, accountHolderName, accountNumber, ifscCode, accountType } = req.body;

    // All fields optional for update, but validate if provided
    if (bankName && !/^[a-zA-Z\s]{3,}$/.test(bankName.trim())) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Bank name must be valid (minimum 3 characters)',
        });
    }

    if (accountHolderName && !/^[a-zA-Z\s]{3,}$/.test(accountHolderName.trim())) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Account holder name must be valid (minimum 3 characters)',
        });
    }

    if (accountNumber && !isValidAccountNumber(accountNumber)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Account number must be 9-18 digits',
        });
    }

    if (ifscCode && !isValidIFSC(ifscCode.toUpperCase())) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid IFSC code (must be 11 alphanumeric characters)',
        });
    }

    if (accountType && !['savings', 'current'].includes(accountType)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Account type must be either "savings" or "current"',
        });
    }

    next();
};

exports.addUPIValidation = (req, res, next) => {
    const { upiId } = req.body;

    if (!upiId) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'UPI ID is required',
        });
    }

    if (!isValidUPI(upiId)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Invalid UPI ID format (e.g., username@bankname)',
        });
    }

    next();
};

exports.setPaymentPreferenceValidation = (req, res, next) => {
    const { preferredPaymentMethod } = req.body;

    if (!preferredPaymentMethod) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Preferred payment method is required',
        });
    }

    if (!['bank', 'upi', 'none'].includes(preferredPaymentMethod)) {
        return res.status(status.BadRequest).json({
            success: false,
            message: 'Preferred payment method must be "bank", "upi", or "none"',
        });
    }

    next();
};
