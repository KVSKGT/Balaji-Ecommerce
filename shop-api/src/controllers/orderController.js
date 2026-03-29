const orderService = require('../services/orderService');
const { Order, OrderItem, Product } = require('../models');

const getUserOrders = async (userId) => {
  return await Order.findAll({
    where: { user_id: userId },
    include: [
      {
        model: OrderItem,
        as: 'items', // Ensure this matches the 'as' in your model associations
        include: [
          {
            model: Product,
            attributes: ['name', 'price', 'image_url'] // Only get what the UI needs
          }
        ]
      }
    ],
    order: [['createdAt', 'DESC']] // Newest orders at the top
  });
};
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


module.exports = { processCheckout, getMyOrders, getUserOrders };