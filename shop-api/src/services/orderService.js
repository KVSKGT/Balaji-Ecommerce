const { Order, OrderItem, CartItem, Product, sequelize } = require('../models');

const checkout = async (userId) => {
  // 1. Fetch the user's cart
  const cartItems = await CartItem.findAll({
    where: { user_id: userId },
    include: [Product]
  });

  if (cartItems.length === 0) {
    throw { status: 400, message: 'Cannot checkout with an empty cart' };
  }

  // 2. Start the Database Transaction
  const transaction = await sequelize.transaction();

  try {
    let orderTotal = 0;

    // Calculate total and verify stock before doing anything else
    for (const item of cartItems) {
      if (item.Product.stock < item.quantity) {
        throw { status: 400, message: `Not enough stock for ${item.Product.name}` };
      }
      orderTotal += parseFloat(item.Product.price) * item.quantity;
    }

    // 3. Create the Order document
    const order = await Order.create({
      user_id: userId,
      total: orderTotal,
      status: 'PENDING'
    }, { transaction });

    // 4. Move items from Cart to OrderItems, lock in the price, and reduce stock
    for (const item of cartItems) {
      const subtotal = parseFloat(item.Product.price) * item.quantity;

      // Lock in the price_at_buy
      await OrderItem.create({
        order_id: order.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price_at_buy: item.Product.price, 
        subtotal: subtotal
      }, { transaction });

      // Deduct the inventory stock
      item.Product.stock -= item.quantity;
      await item.Product.save({ transaction });
    }

    // 5. Empty the user's cart
    await CartItem.destroy({
      where: { user_id: userId },
      transaction
    });

    // 6. If everything above worked perfectly, commit the changes to the database!
    await transaction.commit();
    return order;

  } catch (error) {
    // 7. If ANYTHING fails (e.g., database crashes halfway), undo everything.
    await transaction.rollback();
    throw error;
  }
};

const getUserOrders = async (userId) => {
  // Fetch all orders for a user, sorted by newest first
  return await Order.findAll({
    where: { user_id: userId },
    include: [{
      model: OrderItem,
      include: [{ model: Product, attributes: ['id', 'name', 'image_url'] }]
    }],
    order: [['createdAt', 'DESC']]
  });
};

module.exports = { checkout, getUserOrders };