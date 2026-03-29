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
        return_url: 'http://localhost:3000/checkout/success',
        cancel_url: 'http://localhost:3000/checkout/cancel',
        user_action: 'PAY_NOW'
      }
    })
  });

  const paypalData = await response.json();
  return { paypalOrderId: paypalData.id, links: paypalData.links, dbOrderId: order.id };
};

const capturePayment = async (paypalOrderId, dbOrderId) => {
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

if (data.status !== 'COMPLETED') {
  console.error("PayPal Capture Error:", data); // This helps you see why it failed in the terminal
}

  if (data.status === 'COMPLETED') {
    // We need to 'include' the User model so we know who to email
    const order = await Order.findByPk(dbOrderId, {
      include: [{ model: User, attributes: ['email'] }]
    });

    if (order) {
      order.status = 'PAID';
      await order.save();

      // NEW: Send the automated email!
      // We don't use 'await' here because we don't want the user to wait for the email to send before seeing the success screen.
      if (order.User && order.User.email) {
         sendOrderConfirmation(order.User.email, order.id, order.total);
      }
    }
    return { status: 'success', message: 'Payment captured and order updated' };
  }
};

// Update your exports to include the new function
module.exports = { createPaymentIntent, capturePayment };