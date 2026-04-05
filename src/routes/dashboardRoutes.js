const express = require('express');
const { getSummary, getMonthlyTrends } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(protect, authorize(ROLES.ANALYST, ROLES.ADMIN));

router.get('/summary', getSummary);
router.get('/trends/monthly', getMonthlyTrends);

module.exports = router;
