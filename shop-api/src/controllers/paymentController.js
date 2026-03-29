const orderService = require('../services/orderService');
const paymentService = require('../services/paymentService');

const startCheckout = async (req, res, next) => {
  try {
    // 1. Transform Cart into a Database Order
    // Ensure req.user exists (this requires your Auth middleware!)
    const dbOrder = await orderService.checkout(req.user.id);

    // 2. Pass that new Order's ID to PayPal
    const paypalInfo = await paymentService.createPaymentIntent(dbOrder.id, req.user.id);

    // 3. FIND THE APPROVAL LINK
    // PayPal returns an array of links. We need the one where rel is 'approve'
    const approvalLink = paypalInfo.links.find(link => link.rel === 'approve');

    // 4. Send it back in the format the Frontend expects
    res.status(200).json({
      status: 'success',
      approval_url: approvalLink ? approvalLink.href : null,
      dbOrderId: dbOrder.id 
    });
  } catch (error) {
    console.error("PAYMENT ERROR:", error); // Log this so you see it in VS Code!
    next(error);
  }
};

const capturePayment = async (req, res, next) => {
  try {
    const { paypal_order_id, db_order_id } = req.body;
    const result = await paymentService.capturePayment(paypal_order_id, db_order_id, req.user.id);

    res.status(200).json({
      status: 'success',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { 
  startCheckout, 
  capturePayment 
};