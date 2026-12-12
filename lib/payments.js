'use strict';

const crypto = require('node:crypto');
const config = require('../config');
const db = require('./db');
const { hmac, safeEqual, randomId, money } = require('./util');

const PROVIDER = config.payments.provider;

async function razorpayRequest(path, options = {}) {
  if (!config.razorpay.enabled) throw new Error('Razorpay is not configured');
  const auth = Buffer.from(`${config.razorpay.keyId}:${config.razorpay.keySecret}`).toString('base64');
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...options,
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body?.error?.description || body?.error?.reason || `Razorpay error (${response.status})`;
    throw new Error(message);
  }
  return body;
}

async function cashfreeRequest(path, options = {}) {
  if (!config.cashfree.enabled) throw new Error('Cashfree is not configured');
  const base = config.cashfree.env === 'production'
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg';
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      'x-client-id': config.cashfree.appId,
      'x-client-secret': config.cashfree.secretKey,
      'x-api-version': config.cashfree.apiVersion,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body?.message || body?.error?.description || `Cashfree error (${response.status})`;
    throw new Error(message);
  }
  return body;
}

function upiUri(booking, amount) {
  if (!config.bank.upiId) return null;
  const params = new URLSearchParams({
    pa: config.bank.upiId,
    pn: config.bank.upiName,
    am: Number(amount).toFixed(2),
    cu: 'INR',
    tn: `Booking ${booking.id}`,
    tr: booking.id,
  });
  return `upi://pay?${params.toString()}`;
}

function customerPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits || '9999999999';
}

function demoOrder(booking, payable, note) {
  const orderId = `order_demo_${booking.id}_${Date.now()}`;
  const id = db.recordPayment({
    bookingId: booking.id,
    provider: 'demo',
    providerRef: orderId,
    amount: payable,
    status: 'created',
    method: 'demo',
    note: note || 'Preview mode order',
    raw: { demo: true },
  });
  db.logEvent(booking.id, 'payment_started', `Preview payment order created for ${money(payable)}`);
  return {
    demo: true,
    provider: 'demo',
    orderId,
    amount: Math.round(payable * 100),
    currency: 'INR',
    keyId: null,
    paymentSessionId: null,
    mode: 'test',
    paymentRowId: id,
  };
}

async function createCashfreeOrder(booking, payable, note) {
  const orderId = `${booking.id}${Date.now().toString(36)}`.replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
  const order = await cashfreeRequest('/orders', {
    method: 'POST',
    body: JSON.stringify({
      order_id: orderId,
      order_amount: payable,
      order_currency: 'INR',
      customer_details: {
        customer_id: booking.id,
        customer_name: booking.customer_name || 'Customer',
        customer_email: booking.email || 'guest@riverandskytravels.in',
        customer_phone: customerPhone(booking.phone),
      },
      order_meta: {
        return_url: `${config.siteUrl}/pay/return?ref=${booking.id}&order_id={order_id}`,
        notify_url: `${config.siteUrl}/api/webhooks/cashfree`,
      },
      order_note: note || `River & Sky booking ${booking.id}`,
    }),
  });
  if (!order.payment_session_id) throw new Error('Cashfree did not return a payment session. Check the API keys and environment.');

  const id = db.recordPayment({
    bookingId: booking.id,
    provider: 'cashfree',
    providerRef: orderId,
    amount: payable,
    status: 'created',
    method: 'checkout',
    note: note || 'Cashfree order',
    raw: order,
  });
  db.logEvent(booking.id, 'payment_started', `Cashfree order ${orderId} created for ${money(payable)}`);
  return {
    demo: false,
    provider: 'cashfree',
    orderId,
    paymentSessionId: order.payment_session_id,
    amount: Math.round(payable * 100),
    currency: 'INR',
    keyId: null,
    mode: config.cashfree.env,
    paymentRowId: id,
  };
}

async function createOrder(booking, amount, note = '') {
  const payable = Math.round(Number(amount) * 100) / 100;
  if (payable < 1) throw new Error('Nothing left to pay on this booking.');

  // Abandon older open attempts for the same booking.
  db.run(
    "UPDATE payments SET status = 'abandoned', updated_at = ? WHERE booking_id = ? AND status = 'created'",
    new Date().toISOString(),
    booking.id
  );

  if (!config.payments.enabled) {
    if (!config.sampleMode) throw new Error('Online payment is not available yet. Please contact the desk to pay.');
    return demoOrder(booking, payable, note);
  }
  if (PROVIDER === 'cashfree') return createCashfreeOrder(booking, payable, note);

  const order = await razorpayRequest('/orders', {
    method: 'POST',
    body: JSON.stringify({
      amount: Math.round(payable * 100),
      currency: 'INR',
      receipt: booking.id,
      notes: { booking_id: booking.id, customer: booking.customer_name },
    }),
  });
  const id = db.recordPayment({
    bookingId: booking.id,
    provider: 'razorpay',
    providerRef: order.id,
    amount: payable,
    status: 'created',
    method: 'checkout',
    note: note || 'Razorpay order',
    raw: order,
  });
  db.logEvent(booking.id, 'payment_started', `Razorpay order created for ${money(payable)}`);
  return {
    demo: false,
    provider: 'razorpay',
    orderId: order.id,
    paymentSessionId: null,
    amount: order.amount,
    currency: order.currency,
    keyId: config.razorpay.keyId,
    mode: 'test',
    paymentRowId: id,
  };
}

async function verifyPayment({ orderId, paymentId, signature, bookingId }) {
  if (!config.payments.enabled && !config.sampleMode) throw new Error('Online payment is not available yet.');
  if (PROVIDER === 'cashfree') {
    throw new Error('Cashfree payments are verified on the return page, not with a client signature.');
  }
  const booking = db.getBooking(bookingId);
  if (!booking) throw new Error('Booking not found');
  const payment = db.get(
    'SELECT * FROM payments WHERE booking_id = ? AND (provider_ref = ? OR provider_ref = ?)',
    booking.id,
    orderId,
    paymentId || orderId
  );
  if (!payment) throw new Error('Payment attempt not found');

  if (config.razorpay.enabled) {
    const expected = hmac(config.razorpay.keySecret, `${orderId}|${paymentId}`);
    if (!safeEqual(expected, signature || '')) {
      db.updatePayment(payment.id, { status: 'failed', note: 'Signature verification failed' });
      db.logEvent(booking.id, 'payment_failed', 'Razorpay signature verification failed');
      throw new Error('Payment signature did not match. Please contact support.');
    }
  } else if (!String(orderId).startsWith('order_demo_')) {
    throw new Error('Preview mode only accepts preview orders.');
  }

  db.updatePayment(payment.id, {
    status: 'captured',
    providerRef: paymentId || payment.provider_ref,
    method: config.razorpay.enabled ? 'razorpay' : 'demo',
    note: `Captured ${paymentId || ''}`.trim(),
    raw: { orderId, paymentId, signature: signature ? 'verified' : 'demo' },
  });
  db.logEvent(booking.id, 'payment_captured', `Payment ${paymentId || ''} captured for ${money(payment.amount)}`);
  return db.recalcBooking(booking.id);
}

async function verifyCashfreeReturn({ bookingId, orderId }) {
  const booking = db.getBooking(bookingId);
  if (!booking) throw new Error('Booking not found');
  const payment = db.get(
    'SELECT * FROM payments WHERE booking_id = ? AND provider_ref = ?',
    booking.id,
    orderId
  );
  if (!payment) throw new Error('Cashfree order not found for this booking.');
  if (payment.status === 'captured') return db.getBooking(booking.id);

  const payments = await cashfreeRequest(`/orders/${encodeURIComponent(orderId)}/payments`);
  const list = Array.isArray(payments) ? payments : [];
  const success = list.find((item) => String(item.payment_status).toUpperCase() === 'SUCCESS');
  if (!success) throw new Error('Cashfree has not confirmed a successful payment for this order yet.');

  db.updatePayment(payment.id, {
    status: 'captured',
    method: 'cashfree',
    note: `Cashfree payment ${success.cf_payment_id || ''}`.trim(),
    raw: success,
  });
  db.logEvent(booking.id, 'payment_captured', `Cashfree payment ${money(payment.amount)} captured`);
  return db.recalcBooking(booking.id);
}

function markManualPayment(booking, { method, reference, amount, note }) {
  const payable = Math.round(Number(amount) * 100) / 100;
  if (!payable || payable < 1) throw new Error('Enter a valid amount.');
  if (payable > Number(booking.balance) + 0.5) throw new Error('Amount is more than the balance due on this booking.');
  const id = db.recordPayment({
    bookingId: booking.id,
    provider: method === 'upi' ? 'upi' : 'bank',
    providerRef: reference || '',
    amount: payable,
    status: 'verification_pending',
    method,
    note: note || 'Customer submitted payment reference',
    raw: { reference },
  });
  db.logEvent(
    booking.id,
    'payment_submitted',
    `${method === 'upi' ? 'UPI' : 'Bank'} payment of ${money(payable)} submitted (ref ${reference || 'n/a'})`
  );
  return db.recalcBooking(booking.id);
}

function confirmManualPayment(paymentId) {
  const payment = db.get('SELECT * FROM payments WHERE id = ?', paymentId);
  if (!payment) throw new Error('Payment not found');
  db.updatePayment(paymentId, { status: 'captured', note: `${payment.note || ''} · verified by ops`.trim() });
  db.logEvent(payment.booking_id, 'payment_verified', `Manual payment ${money(payment.amount)} verified`);
  return db.recalcBooking(payment.booking_id);
}

function rejectManualPayment(paymentId, reason = '') {
  const payment = db.get('SELECT * FROM payments WHERE id = ?', paymentId);
  if (!payment) throw new Error('Payment not found');
  db.updatePayment(paymentId, { status: 'rejected', note: reason || 'Rejected by ops' });
  db.logEvent(payment.booking_id, 'payment_rejected', reason || 'Manual payment rejected');
  return db.recalcBooking(payment.booking_id);
}

async function createPaymentLink(booking, amount) {
  const payable = Math.round(Number(amount) * 100) / 100;
  if (!config.payments.enabled || PROVIDER === 'cashfree') {
    return {
      demo: !config.payments.enabled,
      url: `${config.siteUrl}/pay?ref=${booking.id}`,
      note: config.payments.enabled
        ? 'Cashfree: share this checkout link; the customer pays by card/UPI on the payment page.'
        : 'Preview mode checkout link',
    };
  }
  const link = await razorpayRequest('/payment_links', {
    method: 'POST',
    body: JSON.stringify({
      amount: Math.round(payable * 100),
      currency: 'INR',
      accept_partial: false,
      description: `River & Sky Travels — booking ${booking.id}`,
      customer: {
        name: booking.customer_name,
        email: booking.email,
        contact: booking.phone,
      },
      notify: { sms: true, email: true },
      reminder_enable: true,
      notes: { booking_id: booking.id },
      callback_url: `${config.siteUrl}/pay?ref=${booking.id}`,
      callback_method: 'get',
    }),
  });
  db.logEvent(booking.id, 'payment_link', `Payment link created for ${money(payable)}`);
  return { demo: false, url: link.short_url, id: link.id };
}

function verifyWebhook(rawBody, signature) {
  if (!config.razorpay.webhookSecret) return false;
  const expected = hmac(config.razorpay.webhookSecret, rawBody);
  return safeEqual(expected, signature || '');
}

function verifyCashfreeWebhook(rawBody, signature, timestamp) {
  if (!config.cashfree.secretKey || !timestamp) return false;
  const signed = `${timestamp}${rawBody}`;
  const base64 = crypto.createHmac('sha256', config.cashfree.secretKey).update(signed).digest('base64');
  const hex = crypto.createHmac('sha256', config.cashfree.secretKey).update(signed).digest('hex');
  return safeEqual(base64, signature || '') || safeEqual(hex, signature || '');
}

function handleWebhook(event) {
  const type = event?.event;
  const paymentEntity = event?.payload?.payment?.entity;
  const orderId = paymentEntity?.order_id;
  if (!orderId) return { ok: true, ignored: true };
  const payment = db.get('SELECT * FROM payments WHERE provider_ref = ?', orderId)
    || db.get('SELECT * FROM payments WHERE provider_ref = ?', paymentEntity.id);
  if (!payment) return { ok: true, ignored: true, reason: 'unknown order' };

  if (type === 'payment.captured' || type === 'order.paid') {
    if (payment.status !== 'captured') {
      db.updatePayment(payment.id, {
        status: 'captured',
        providerRef: paymentEntity.id,
        method: 'razorpay',
        note: `Webhook ${type}`,
        raw: event,
      });
      db.logEvent(payment.booking_id, 'payment_captured', `Webhook confirmed payment ${paymentEntity.id}`);
      db.recalcBooking(payment.booking_id);
    }
  } else if (type === 'payment.failed') {
    db.updatePayment(payment.id, { status: 'failed', note: 'Payment failed at gateway', raw: event });
    db.logEvent(payment.booking_id, 'payment_failed', 'Gateway reported a failed payment');
  } else if (type === 'refund.processed') {
    const amount = Number(event?.payload?.refund?.entity?.amount || 0) / 100;
    db.recordPayment({
      bookingId: payment.booking_id,
      provider: 'razorpay',
      providerRef: event?.payload?.refund?.entity?.id || `refund_${randomId(8)}`,
      amount: -Math.abs(amount),
      status: 'captured',
      method: 'refund',
      note: 'Refund processed',
      raw: event,
    });
    db.logEvent(payment.booking_id, 'refund', `Refund of ${money(amount)} processed`);
    db.recalcBooking(payment.booking_id);
  }
  return { ok: true };
}

function handleCashfreeWebhook(event) {
  const type = String(event?.type || '').toUpperCase();
  const orderId = event?.data?.order?.order_id;
  if (!orderId) return { ok: true, ignored: true };
  const payment = db.get('SELECT * FROM payments WHERE provider_ref = ?', orderId);
  if (!payment) return { ok: true, ignored: true, reason: 'unknown order' };
  const entity = event?.data?.payment || {};

  if (type === 'PAYMENT_SUCCESS_WEBHOOK' || String(entity.payment_status).toUpperCase() === 'SUCCESS') {
    if (payment.status !== 'captured') {
      db.updatePayment(payment.id, {
        status: 'captured',
        method: 'cashfree',
        note: `Webhook ${type} · ${entity.cf_payment_id || ''}`.trim(),
        raw: event,
      });
      db.logEvent(payment.booking_id, 'payment_captured', `Cashfree webhook confirmed payment ${entity.cf_payment_id || ''}`);
      db.recalcBooking(payment.booking_id);
    }
  } else if (type === 'PAYMENT_FAILED_WEBHOOK' || type === 'PAYMENT_USER_DROPPED_WEBHOOK') {
    if (payment.status !== 'captured') {
      db.updatePayment(payment.id, { status: 'failed', note: `Cashfree ${type}`, raw: event });
      db.logEvent(payment.booking_id, 'payment_failed', `Cashfree reported ${type}`);
    }
  } else if (type === 'REFUND_STATUS_WEBHOOK') {
    const refund = event?.data?.refund || {};
    if (String(refund.refund_status).toUpperCase() === 'SUCCESS') {
      const amount = Number(refund.refund_amount || 0);
      db.recordPayment({
        bookingId: payment.booking_id,
        provider: 'cashfree',
        providerRef: refund.cf_refund_id || `refund_${randomId(8)}`,
        amount: -Math.abs(amount),
        status: 'captured',
        method: 'refund',
        note: 'Cashfree refund processed',
        raw: event,
      });
      db.logEvent(payment.booking_id, 'refund', `Cashfree refund of ${money(amount)} processed`);
      db.recalcBooking(payment.booking_id);
    }
  }
  return { ok: true };
}

module.exports = {
  PROVIDER,
  razorpayRequest,
  cashfreeRequest,
  upiUri,
  createOrder,
  verifyPayment,
  verifyCashfreeReturn,
  markManualPayment,
  confirmManualPayment,
  rejectManualPayment,
  createPaymentLink,
  verifyWebhook,
  verifyCashfreeWebhook,
  handleWebhook,
  handleCashfreeWebhook,
};
