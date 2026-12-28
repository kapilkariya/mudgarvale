const express = require('express');
const crypto = require('crypto');
const Order = require('../models/Order');
const User = require('../models/User');
const CheckoutSession = require('../models/CheckoutSession');
const { sendOrderConfirmationEmail } = require('../utils/email');

const router = express.Router();

const isValidSignature = (rawBody, signature) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!webhookSecret || !signature) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
  const receivedBuffer = Buffer.from(signature, 'utf8');

  return expectedBuffer.length === receivedBuffer.length
    && crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
};

// ✅ Meta CAPI helpers — inline (no separate utils/meta.js needed)
const sha256Hex = (value) =>
  value
    ? crypto.createHash('sha256').update(String(value).trim().toLowerCase()).digest('hex')
    : undefined;

const sendMetaPurchaseEvent = async ({
  eventId,
  eventTime,
  value,
  currency,
  orderNumber,
  contentIds,
  contents,
  numItems,
  email,
  phone,
  name,
  city,
  state,
  country,
}) => {
  const pixelId = process.env.META_PIXEL_ID;
  const accessToken = process.env.META_ACCESS_TOKEN;
  const apiVersion = process.env.META_API_VERSION || 'v19.0';

  if (!pixelId || !accessToken) {
    console.warn('[meta] META_PIXEL_ID or META_ACCESS_TOKEN missing — skipping Purchase');
    return null;
  }

  const [firstName, ...restName] = String(name || '').trim().split(' ');
  const lastName = restName.join(' ');

  const user_data = {};
  if (email) user_data.em = [sha256Hex(email)];
  if (phone) user_data.ph = [sha256Hex(String(phone).replace(/\D/g, ''))];
  if (firstName) user_data.fn = [sha256Hex(firstName)];
  if (lastName) user_data.ln = [sha256Hex(lastName)];
  if (city) user_data.ct = [sha256Hex(city)];
  if (state) user_data.st = [sha256Hex(state)];
  if (country) user_data.country = [sha256Hex(country)];

  const payload = {
    data: [
      {
        event_name: 'Purchase',
        event_time: eventTime || Math.floor(Date.now() / 1000),
        event_id: eventId, // dedupe key (Razorpay order id — matches browser eventID)
        action_source: 'website',
        user_data,
        custom_data: {
          currency: currency || 'INR',
          value,
          order_id: orderNumber,
          content_ids: contentIds,
          content_type: 'product',
          contents,
          num_items: numItems,
        },
      },
    ],
  };

  const url = `https://graph.facebook.com/${apiVersion}/${pixelId}/events?access_token=${accessToken}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Meta CAPI error (${response.status}): ${JSON.stringify(data)}`);
  }
  return data;
};

const saveCapturedPayment = async (payment) => {
  const existingOrder = await Order.findOne({ razorpayPaymentId: payment.id });
  if (existingOrder) {
    console.log(`Razorpay webhook ignored duplicate payment: ${payment.id}`);
    return existingOrder;
  }

  const order = await Order.findOne({
    razorpayOrderId: payment.order_id,
    paymentStatus: 'pending',
  });

  if (!order) {
    console.log(`Razorpay webhook: no matching pending order found for captured payment ${payment.order_id}`);
    return null;
  }

  order.razorpayPaymentId = payment.id;
  order.paymentStatus = 'paid';
  order.orderStatus = 'confirmed';
  order.paidAmount = payment.amount / 100;
  order.remainingAmount = Math.max(order.totalAmount - order.paidAmount, 0);
  order.razorpayPaymentEmail = payment.email || '';
  order.razorpayPaymentContact = payment.contact || '';
  order.razorpayPaymentNotes = payment.notes || {};
  order.paymentCapturedAt = payment.created_at ? new Date(payment.created_at * 1000) : new Date();
  await order.save();

  console.log('Razorpay webhook order updated successfully:', {
    orderId: order._id,
    orderNumber: order.orderNumber,
    razorpayPaymentId: payment.id,
  });

  // ✅ Meta Purchase — fired when the order is confirmed
  try {
    const metaUser = order.userId ? await User.findById(order.userId).select('email name') : null;
    const items = order.items || [];
    const contentIds = items.map((item) => String(item.productId?._id || item.productId || item.name || ''));
    const contents = items.map((item) => ({
      id: String(item.productId?._id || item.productId || item.name || ''),
      quantity: item.quantity || 1,
      item_price: item.price || 0,
      title: item.name || '',
    }));
    const numItems = items.reduce((n, item) => n + (item.quantity || 0), 0);

    await sendMetaPurchaseEvent({
      eventId: payment.order_id,
      eventTime: payment.created_at || Math.floor(Date.now() / 1000),
      value: order.totalAmount,
      currency: payment.currency || 'INR',
      orderNumber: order.orderNumber,
      contentIds,
      contents,
      numItems,
      email: metaUser?.email || order.address?.email || payment.email || '',
      phone: order.address?.phone || payment.contact || '',
      name: order.address?.name || metaUser?.name || '',
      city: order.address?.city || '',
      state: order.address?.state || '',
      country: order.address?.country || 'India',
    });

    console.log(`[webhook] Meta Purchase sent for ${order.orderNumber} (event_id=${payment.order_id})`);
  } catch (metaErr) {
    console.error(`[webhook] Meta Purchase FAILED for ${order.orderNumber}:`, metaErr);
  }

  // ✅ Send the order confirmation email (once per order) — account email only
  if (order.confirmationEmailSentAt) {
    console.log(`[webhook] Confirmation email already sent for ${order.orderNumber}, skipping`);
  } else {
    try {
      // Registered users get mail at their account email; guests at the order's address email.
      const user = order.userId ? await User.findById(order.userId).select('email name') : null;
      const confirmationEmail = user?.email || order.address?.email;

      if (!confirmationEmail) throw new Error('No recipient email is available for this order');

      const emailResult = await sendOrderConfirmationEmail(
        confirmationEmail,
        user?.name || order.address?.name || 'Customer',
        order.orderNumber
      );

      order.confirmationEmailSentAt = new Date();
      await order.save();

      console.log(`[webhook] Confirmation email sent for ${order.orderNumber} to ${confirmationEmail} (message: ${emailResult.messageId})`);
    } catch (emailError) {
      console.error(`[webhook] Confirmation email FAILED for ${order.orderNumber}:`, emailError);
    }
  }

  // ✅ Order confirmed — remove this user's CheckoutSession (registered users only).
  // Non-blocking: a cleanup failure must never break order confirmation.
  if (order.userId) {
    try {
      const deleted = await CheckoutSession.deleteOne({ userId: order.userId });
      if (deleted.deletedCount > 0) {
        console.log(`CheckoutSession cleared for user ${order.userId} (webhook)`);
      }
    } catch (sessionErr) {
      console.error('Failed to clear CheckoutSession (webhook):', sessionErr);
    }
  }

  return order;
};

const markPaymentFailed = async (razorpayOrderId) => {
  const order = await Order.findOneAndDelete(
    {
      razorpayOrderId,
      paymentStatus: 'pending',
    }
  );

  if (!order) {
    console.log(`Razorpay webhook: no matching pending order found for failed payment ${razorpayOrderId}`);
    return null;
  }

  console.log('Razorpay webhook removed failed pending order:', {
    orderId: order._id,
    orderNumber: order.orderNumber,
  });

  return order;
};

// Razorpay signs the exact request body, so this parser must remain route-local.
router.post('/', express.raw({ type: 'application/json' }), async (req, res) => {
  console.log('Razorpay webhook received');

  const signature = req.get('x-razorpay-signature');
  const signatureIsValid = isValidSignature(req.body, signature);
  console.log(`Razorpay webhook signature verification: ${signatureIsValid ? 'valid' : 'invalid'}`);

  if (!signatureIsValid) {
    return res.status(400).json({ success: false, message: 'Invalid Razorpay webhook signature' });
  }

  try {
    const payload = JSON.parse(req.body.toString('utf8'));
    const payment = payload.payload?.payment?.entity;

    if (payload.event === 'payment.captured') {
      if (!payment?.id || !payment?.order_id) {
        throw new Error('payment.captured payload is missing payment id or order id');
      }

      await saveCapturedPayment(payment);
    } else if (payload.event === 'payment.failed') {
      if (!payment?.order_id) {
        throw new Error('payment.failed payload is missing Razorpay order id');
      }

      await markPaymentFailed(payment.order_id);
    } else {
      console.log(`Razorpay webhook acknowledged unhandled event: ${payload.event}`);
    }
  } catch (error) {
    // A valid webhook is acknowledged even when internal processing fails, to avoid retries.
    console.error('Razorpay webhook processing error:', error);
  }

  return res.status(200).json({ success: true, message: 'Webhook processed' });
});

module.exports = router;