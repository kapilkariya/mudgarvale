const Order = require('../models/Order');
const { PARTNER_REFERRAL_ID } = require('../utils/middleman');

// Read-only dashboard: the referral ID is fixed on the server, never client supplied.
const getPartnerDashboard = async (req, res) => {
  try {
    const orders = await Order.find({ referredBy: PARTNER_REFERRAL_ID })
      .select('orderNumber createdAt totalAmount paymentStatus orderStatus items.name items.quantity')
      .sort({ createdAt: -1 })
      .lean();

    const summary = orders.reduce((stats, order) => {
      stats.totalOrders += 1;
      if (order.orderStatus === 'pending') stats.pendingOrders += 1;
      if (order.orderStatus === 'confirmed') stats.confirmedOrders += 1;
      if (order.orderStatus === 'delivered') stats.deliveredOrders += 1;
      if (order.orderStatus === 'cancelled') stats.cancelledOrders += 1;
      if (order.orderStatus !== 'cancelled') stats.totalSales += Number(order.totalAmount || 0);
      return stats;
    }, { totalOrders: 0, totalSales: 0, pendingOrders: 0, confirmedOrders: 0, deliveredOrders: 0, cancelledOrders: 0 });

    res.status(200).json({ success: true, data: { summary, orders } });
  } catch (error) {
    console.error('Get partner dashboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch partner dashboard data.' });
  }
};

module.exports = { getPartnerDashboard };
