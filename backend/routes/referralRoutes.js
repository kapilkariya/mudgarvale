const express = require('express');
const { validateReferral } = require('../controllers/referralController');

const router = express.Router();
router.get('/:referralId/validate', validateReferral);

module.exports = router;
