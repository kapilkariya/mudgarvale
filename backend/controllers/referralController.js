const { isValidReferralId } = require('../utils/referral');

// @desc    Check whether a referral ID belongs to the configured registry
// @route   GET /api/referrals/:referralId/validate
// @access  Public
const validateReferral = (req, res) => {
  const referralId = String(req.params.referralId || '').trim();
  res.status(200).json({
    success: true,
    data: { valid: isValidReferralId(referralId) },
  });
};

module.exports = { validateReferral };
