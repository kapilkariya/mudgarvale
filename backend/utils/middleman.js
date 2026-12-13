const PARTNER_REFERRAL_ID = '1';

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const isMiddlemanEmail = (email) => [
  process.env.MIDDLEMAN_EMAIL,
  process.env.MIDDLEMAN_SECONDARY_EMAIL || 'middleman@gmail.com',
].map(normalizeEmail).filter(Boolean).includes(normalizeEmail(email));

module.exports = { PARTNER_REFERRAL_ID, isMiddlemanEmail };
