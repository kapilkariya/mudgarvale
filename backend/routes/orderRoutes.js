const express = require('express');
const {
  createOrder,
  verifyPayment,
  cancelPendingOrder,
  getMyOrders,
  getOrderById,
} = require('../controllers/orderController');
const { validateCoupon, getListedCoupons } = require('../controllers/couponController');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Checkout endpoints accept both logged-in users and guests.
router.route('/').post(optionalAuth, createOrder);
router.route('/verify-payment').post(optionalAuth, verifyPayment);
router.route('/cancel-pending').post(optionalAuth, cancelPendingOrder);
router.route('/my-orders').get(protect, getMyOrders);

// Coupon endpoints (checkout page)
router.route('/validate-coupon').post(optionalAuth, validateCoupon);
router.route('/listed-coupons').get(optionalAuth, getListedCoupons);

router.route('/:id').get(protect, getOrderById);

module.exports = router;
