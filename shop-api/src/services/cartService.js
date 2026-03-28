const { CartItem, Product } = require('../models');

const getCart = async (userId) => {
  // Fetch all cart items for this user and include the product details
  return await CartItem.findAll({
    where: { user_id: userId },
    include: [{ 
      model: Product, 
      attributes: ['id', 'name', 'price', 'image_url', 'stock'] 
    }]
  });
};

const addToCart = async (userId, productId, quantity) => {
  // 1. Check if the product exists
  const product = await Product.findByPk(productId);
  if (!product) throw { status: 404, message: 'Product not found' };

  // 2. Check if there is enough stock
  if (product.stock < quantity) {
    throw { status: 400, message: `Only ${product.stock} items left in stock` };
  }

  // 3. Check if the user already has this item in their cart
  let cartItem = await CartItem.findOne({ 
    where: { user_id: userId, product_id: productId } 
  });

  if (cartItem) {
    // If it exists, add to the existing quantity
    const newQuantity = cartItem.quantity + quantity;
    if (product.stock < newQuantity) {
      throw { status: 400, message: `Cannot add more. Only ${product.stock} items in stock.` };
    }
    cartItem.quantity = newQuantity;
    await cartItem.save();
  } else {
    // If it doesn't exist, create a new row
    cartItem = await CartItem.create({
      user_id: userId,
      product_id: productId,
      quantity: quantity
    });
  }

  return cartItem;
};

const updateCartItemQuantity = async (userId, cartItemId, quantity) => {
  const cartItem = await CartItem.findOne({ 
    where: { id: cartItemId, user_id: userId },
    include: [Product]
  });

  if (!cartItem) throw { status: 404, message: 'Cart item not found' };

  if (cartItem.Product.stock < quantity) {
    throw { status: 400, message: `Only ${cartItem.Product.stock} items left in stock` };
  }

  cartItem.quantity = quantity;
  await cartItem.save();
  return cartItem;
};

const removeFromCart = async (userId, cartItemId) => {
  const cartItem = await CartItem.findOne({ where: { id: cartItemId, user_id: userId } });
  if (!cartItem) throw { status: 404, message: 'Cart item not found' };
  
  await cartItem.destroy();
  return { message: 'Item removed from cart' };
};

const clearCart = async (userId) => {
  await CartItem.destroy({ where: { user_id: userId } });
  return { message: 'Cart cleared successfully' };
};

module.exports = { getCart, addToCart, updateCartItemQuantity, removeFromCart, clearCart };