const express = require('express');
const router = express.Router();

const { getDashboardStats, getActivityFeed } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', getDashboardStats);
router.get('/activity', getActivityFeed);

module.exports = router;
