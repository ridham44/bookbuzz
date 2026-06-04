const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');

// GET /api/dashboard/home
router.get('/home', dashboardController.getHomeDashboard);

module.exports = router;
