const express = require('express');
const router = express.Router();
const paymentRoutes = require('./payment.routes'); // 1. Import it
const authRoutes = require('./auth.routes');
const productRoutes = require('./product.routes');
const cartRoutes = require('./cart.routes');
const orderRoutes = require('./order.routes'); // NEW

router.use('/payments', paymentRoutes); // 2. Mount it
router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes); // NEW

module.exports = router;