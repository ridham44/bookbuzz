const Setting = require('../models/setting.model');
const status = require('../utils/statusCodes');

exports.getSellBookMargin = async (req, res) => {
    try {
        const setting = await Setting.findOne({ key: 'sellBookMargin' });
        const margin = setting ? setting.value : 40; // Default to 40% if not found
        return res.status(status.OK).json({ success: true, data: { margin } });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};

exports.setSellBookMargin = async (req, res) => {
    try {
        const { margin } = req.body;
        if (typeof margin !== 'number' || margin < 0 || margin > 100) {
            return res.status(status.BadRequest).json({ success: false, message: 'Invalid margin value' });
        }
        
        await Setting.findOneAndUpdate(
            { key: 'sellBookMargin' },
            { value: margin },
            { upsert: true, new: true }
        );
        
        return res.status(status.OK).json({ success: true, message: 'Sell book margin updated successfully' });
    } catch (error) {
        return res.status(status.InternalServerError).json({ success: false, message: error.message });
    }
};
