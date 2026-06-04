const Policy = require('../models/policy.model');

// Get a specific policy
exports.getPolicy = async (req, res) => {
    try {
        const { type, target } = req.query;
        
        if (!type || !target) {
            return res.status(400).json({
                success: false,
                message: "Please provide both policy type and target"
            });
        }

        const policy = await Policy.findOne({ type, target });

        if (!policy) {
            return res.status(200).json({
                success: true,
                message: "Policy not found",
                data: null
            });
        }

        return res.status(200).json({
            success: true,
            data: policy
        });
    } catch (error) {
        console.error("Error in getPolicy:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Get all policies (typically for Admin dashboard)
exports.getAllPolicies = async (req, res) => {
    try {
        const policies = await Policy.find().sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            data: policies
        });
    } catch (error) {
        console.error("Error in getAllPolicies:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Update or Create a policy
exports.updatePolicy = async (req, res) => {
    try {
        const { type, target, content } = req.body;

        if (!type || !target || !content) {
            return res.status(400).json({
                success: false,
                message: "Please provide type, target, and content"
            });
        }

        const adminId = req.admin ? req.admin.id : null;

        // Use findOneAndUpdate with upsert to create or update
        const policy = await Policy.findOneAndUpdate(
            { type, target },
            { 
                content,
                lastUpdatedBy: adminId
            },
            { new: true, upsert: true, runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "Policy updated successfully",
            data: policy
        });
    } catch (error) {
        console.error("Error in updatePolicy:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
