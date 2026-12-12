const REFERRAL_COOKIE = 'mudgarvale_referral';
const FOUR_DAYS_IN_SECONDS = 4 * 24 * 60 * 60;

export const getReferralId = () => {
  const cookie = document.cookie.split('; ').find((entry) => entry.startsWith(`${REFERRAL_COOKIE}=`));
  return cookie ? decodeURIComponent(cookie.split('=').slice(1).join('=')) : null;
};

export const saveReferralId = (referralId) => {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${REFERRAL_COOKIE}=${encodeURIComponent(referralId)}; Max-Age=${FOUR_DAYS_IN_SECONDS}; Path=/; SameSite=Lax${secure}`;
};
