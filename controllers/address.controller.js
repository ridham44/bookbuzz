const Address = require('../models/address.model');
const status = require('../utils/statusCodes');

exports.createAddress = async (req, res) => {
    try {
        const studentId = req.user.id;
        const data = req.body || {};
        const address = new Address({ studentId, ...data });

        if (data.isDefault) {
            await Address.updateMany({ studentId }, { isDefault: false });
        }

        await address.save();

        return res.status(status.CREATED).json({ success: true, message: 'Address created', data: address });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.getMyAddresses = async (req, res) => {
    try {
        const studentId = req.user.id;
        const addresses = await Address.find({ studentId, deletedAt: null }).sort({ isDefault: -1, createdAt: -1 });
        return res.status(status.OK).json({ success: true, data: addresses });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.getAddressById = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { id } = req.params;
        const address = await Address.findOne({ _id: id, studentId, deletedAt: null });
        if (!address) return res.status(status.NotFound).json({ success: false, message: 'Address not found' });
        return res.status(status.OK).json({ success: true, data: address });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.updateAddress = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { id } = req.params;
        const data = req.body || {};

        const address = await Address.findOne({ _id: id, studentId, deletedAt: null });
        if (!address) return res.status(status.NotFound).json({ success: false, message: 'Address not found' });

        if (data.isDefault) {
            await Address.updateMany({ studentId }, { isDefault: false });
        }

        Object.assign(address, data);
        await address.save();

        return res.status(status.OK).json({ success: true, message: 'Address updated', data: address });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.deleteAddress = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { id } = req.params;
        const address = await Address.findOne({ _id: id, studentId, deletedAt: null });
        if (!address) return res.status(status.NotFound).json({ success: false, message: 'Address not found' });
        address.deletedAt = new Date();
        await address.save();
        return res.status(status.OK).json({ success: true, message: 'Address deleted' });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.setDefaultAddress = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { id } = req.params;
        const address = await Address.findOne({ _id: id, studentId, deletedAt: null });
        if (!address) return res.status(status.NotFound).json({ success: false, message: 'Address not found' });
        await Address.updateMany({ studentId }, { isDefault: false });
        address.isDefault = true;
        await address.save();
        return res.status(status.OK).json({ success: true, message: 'Default address set', data: address });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};
