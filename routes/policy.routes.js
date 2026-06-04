const express = require('express');
const router = express.Router();
const policyController = require('../controllers/policy.controller');
const protect = require('../middleware/auth.middleware');

// Public route to get a specific policy (for user display)
router.get('/', policyController.getPolicy);

// Protected routes (Admin only) for managing policies
router.get('/all', protect, policyController.getAllPolicies);
router.post('/update', protect, policyController.updatePolicy);

module.exports = router;
