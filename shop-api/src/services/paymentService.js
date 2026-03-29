const { sendOrderConfirmation } = require('./emailService');
const { Order, User } = require('../models'); // Ensure User is imported so we can get their email
const generateAccessToken = async () => {
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
  const response = await fetch('https://api-m.sandbox.paypal.com/v1/oauth2/token', {
    method: 'POST',
    body: 'grant_type=client_credentials',
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = await response.json();
  return data.access_token;
};

const createPaymentIntent = async (orderId, userId) => {
  const order = await Order.findOne({ where: { id: orderId, user_id: userId } });
  if (!order) throw { status: 404, message: 'Order not found' };

  const accessToken = await generateAccessToken();
  const response = await fetch('https://api-m.sandbox.paypal.com/v2/checkout/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: order.id.toString(),
        amount: { currency_code: 'USD', value: parseFloat(order.total).toFixed(2) }
      }],
      application_context: {
        return_url: 'http://localhost:5173/checkout/success',
        cancel_url: 'http://localhost:5173/checkout/cancel',
        user_action: 'PAY_NOW'
      }
    })
  });

  const paypalData = await response.json();
  return { paypalOrderId: paypalData.id, links: paypalData.links, dbOrderId: order.id };
};

const capturePayment = async (paypalOrderId, dbOrderId, userId) => {
  if (!paypalOrderId) {
    throw { status: 400, message: 'paypal_order_id is required' };
  }

  const accessToken = await generateAccessToken();

  // 1. Tell PayPal to capture the funds
  const response = await fetch(`https://api-m.sandbox.paypal.com/v2/checkout/orders/${paypalOrderId}/capture`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    const paypalMessage = data?.details?.[0]?.description || data?.message || 'PayPal capture request failed';
    throw { status: response.status, message: paypalMessage };
  }

  if (data.status !== 'COMPLETED') {
    throw { status: 400, message: `PayPal capture not completed (status: ${data.status || 'UNKNOWN'})` };
  }

  // Fallback to PayPal purchase unit reference_id when frontend does not send db_order_id.
  const referenceOrderId = data?.purchase_units?.[0]?.reference_id;
  const resolvedOrderId = dbOrderId || referenceOrderId;

  if (!resolvedOrderId) {
    throw { status: 500, message: 'Payment captured but could not resolve local order id' };
  }

  const orderWhere = { id: resolvedOrderId };
  if (userId) {
    orderWhere.user_id = userId;
  }

  const order = await Order.findOne({
    where: orderWhere,
    include: [{ model: User, attributes: ['email'] }]
  });

  if (!order) {
    throw { status: 404, message: 'Order not found for captured payment' };
  }

  order.status = 'PAID';
  await order.save();

  if (order.User && order.User.email) {
    Promise.resolve(sendOrderConfirmation(order.User.email, order.id, order.total)).catch((emailError) => {
      console.error('Order confirmation email failed:', emailError);
    });
  }

  return { status: 'success', message: 'Payment captured and order updated', order_id: order.id };
};

// Update your exports to include the new function
module.exports = { createPaymentIntent, capturePayment };