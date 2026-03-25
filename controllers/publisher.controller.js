const Publisher = require('../models/publisher.model');
const status = require('../utils/statusCodes');

exports.createPublisher = async (req, res) => {
    try {
        const { name, email, phone, website, address } = req.body;

        let publisher = await Publisher.findOne({ email, deletedAt: null });

        if (publisher) {
            return res.status(status.Conflict).json({
                success: false,
                message: 'Publisher already exists',
            });
        }

        publisher = await Publisher.create({
            name,
            email,
            phone,
            website,
            address,
        });

        return res.status(status.OK).json({
            success: true,
            message: 'Publisher added successfully',
            data: publisher,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getPublishers = async (req, res) => {
    try {
        const { search, page = 1, limit = 5 } = req.query;

        const skip = (page - 1) * limit;

        let matchFilter = { deletedAt: null };

        
        if (search) {
            matchFilter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { website: { $regex: search, $options: 'i' } },
            ];
        }

        const result = await Publisher.aggregate([
            {
                $match: matchFilter,
            },

            
            {
                $facet: {
                    publishers: [{ $sort: { createdAt: -1 } }, { $skip: Number(skip) }, { $limit: Number(limit) }],

                    
                    totalCount: [{ $count: 'count' }],

                    stats: [
                        {
                            $group: {
                                _id: null,
                                total: { $sum: 1 },
                                emailReady: {
                                    $sum: {
                                        $cond: [{ $and: [{ $ne: ['$email', null] }, { $ne: ['$email', ''] }] }, 1, 0],
                                    },
                                },
                                phoneReady: {
                                    $sum: {
                                        $cond: [{ $and: [{ $ne: ['$phone', null] }, { $ne: ['$phone', ''] }] }, 1, 0],
                                    },
                                },
                                websiteReady: {
                                    $sum: {
                                        $cond: [{ $and: [{ $ne: ['$website', null] }, { $ne: ['$website', ''] }] }, 1, 0],
                                    },
                                },
                            },
                        },
                    ],
                },
            },
        ]);

        const publishers = result[0].publishers;
        const totalCount = result[0].totalCount[0]?.count || 0;
        const stats = result[0].stats[0] || {
            total: 0,
            emailReady: 0,
            phoneReady: 0,
            websiteReady: 0,
        };

        return res.status(status.OK).json({
            success: true,
            data: publishers,

            pagination: {
                total: totalCount,
                page: Number(page),
                limit: Number(limit),
            },

            stats: {
                totalPublishers: stats.total,
                emailReady: stats.emailReady,
                phoneReady: stats.phoneReady,
                websiteReady: stats.websiteReady,
            },
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getPublisherById = async (req, res) => {
    try {
        const publisher = await Publisher.findOne({
            _id: req.params.id,
            deletedAt: null,
        });

        if (!publisher) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Publisher not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            data: publisher,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updatePublisher = async (req, res) => {
    try {
        const { name, email, phone, website, address } = req.body;

        const publisher = await Publisher.findOneAndUpdate(
            { _id: req.params.id, deletedAt: null },
            { name, email, phone, website, address },
            { new: true },
        );

        if (!publisher) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Publisher not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            message: 'Publisher updated successfully',
            data: publisher,
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};

exports.deletePublisher = async (req, res) => {
    try {
        const publisher = await Publisher.findOneAndUpdate(
            { _id: req.params.id, deletedAt: null },
            { deletedAt: new Date() },
            { new: true },
        );

        if (!publisher) {
            return res.status(status.NotFound).json({
                success: false,
                message: 'Publisher not found',
            });
        }

        return res.status(status.OK).json({
            success: true,
            message: 'Publisher deleted successfully',
        });
    } catch (error) {
        return res.status(status.InternalServerError).json({
            success: false,
            message: error.message,
        });
    }
};
