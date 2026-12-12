const REFERRAL_ID_RE = /^\d+$/;

const configuredReferralIds = () => new Set(
  String(process.env.REFERRAL_IDS || '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => REFERRAL_ID_RE.test(id))
);

const normalizeReferralId = (referralId) => String(referralId || '').trim();

const isValidReferralId = (referralId) => {
  const normalized = normalizeReferralId(referralId);
  return REFERRAL_ID_RE.test(normalized) && configuredReferralIds().has(normalized);
};

const validatedReferralIdOrNull = (referralId) => (
  isValidReferralId(referralId) ? normalizeReferralId(referralId) : null
);

module.exports = { isValidReferralId, validatedReferralIdOrNull };
