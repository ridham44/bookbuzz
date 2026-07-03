const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');

const authorize = require('../middleware/authorize.middleware');
const auth = require('../middleware/auth.middleware');

// GET /api/dashboard/home
router.get('/home', dashboardController.getHomeDashboard);

// Admin routes for Home Content
router.get('/admin/home', auth, authorize('admin'), dashboardController.getAdminHomeContent);
router.put('/admin/home', auth, authorize('admin'), dashboardController.updateAdminHomeContent);

module.exports = router;
