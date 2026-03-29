const orderService = require('../services/orderService');
const paymentService = require('../services/paymentService');

const startCheckout = async (req, res, next) => {
  try {
    // 1. Transform Cart into a Database Order
    const dbOrder = await orderService.checkout(req.user.id);

    // 2. Pass that new Order's ID to PayPal
    const paypalInfo = await paymentService.createPaymentIntent(dbOrder.id, req.user.id);

    // 3. Send links back to Postman
    res.status(200).json({
      status: 'success',
      data: {
        links: paypalInfo.links,
        dbOrderId: dbOrder.id 
      }
    });
  } catch (error) {
    next(error);
  }
};

// NEW: You were missing this controller function!
const capturePayment = async (req, res, next) => {
  try {
    const { paypal_order_id, db_order_id } = req.body;

    const result = await paymentService.capturePayment(paypal_order_id, db_order_id);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// NEW: You were missing the exports!
module.exports = { 
  startCheckout, 
  capturePayment 
};