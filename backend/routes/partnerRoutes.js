const express = require('express');
const { protect, middlemanOnly } = require('../middleware/auth');
const { getPartnerDashboard } = require('../controllers/partnerController');

const router = express.Router();
router.get('/dashboard', protect, middlemanOnly, getPartnerDashboard);

module.exports = router;
