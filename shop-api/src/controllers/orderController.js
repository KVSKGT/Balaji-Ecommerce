const orderService = require('../services/orderService');

const processCheckout = async (req, res, next) => {
  try {
    const order = await orderService.checkout(req.user.id);
    res.status(201).json({ status: 'success', data: { order } });
  } catch (error) {
    next(error);
  }
};

const getMyOrders = async (req, res, next) => {
  try {
    const orders = await orderService.getUserOrders(req.user.id);
    res.status(200).json({ status: 'success', data: { orders } });
  } catch (error) {
    next(error);
  }
};

module.exports = { processCheckout, getMyOrders };