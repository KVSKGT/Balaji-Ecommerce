const cartService = require('../services/cartService');

const getMyCart = async (req, res, next) => {
  try {
    // req.user.id comes from the authentication middleware
    const cart = await cartService.getCart(req.user.id);
    res.status(200).json({ status: 'success', data: { cart } });
  } catch (error) {
    next(error);
  }
};

const addItem = async (req, res, next) => {
  try {
    const { product_id, quantity } = req.body;
    const cartItem = await cartService.addToCart(req.user.id, product_id, quantity);
    res.status(201).json({ status: 'success', data: { cartItem } });
  } catch (error) {
    next(error);
  }
};

const updateItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cartItem = await cartService.updateCartItemQuantity(req.user.id, req.params.id, quantity);
    res.status(200).json({ status: 'success', data: { cartItem } });
  } catch (error) {
    next(error);
  }
};

const removeItem = async (req, res, next) => {
  try {
    const result = await cartService.removeFromCart(req.user.id, req.params.id);
    res.status(200).json({ status: 'success', data: result });
  } catch (error) {
    next(error);
  }
};

const clearMyCart = async (req, res, next) => {
  try {
    const result = await cartService.clearCart(req.user.id);
    res.status(200).json({ status: 'success', data: result });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyCart, addItem, updateItem, removeItem, clearMyCart };