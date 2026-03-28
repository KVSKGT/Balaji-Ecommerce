const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const productRoutes = require('./product.routes');
const cartRoutes = require('./cart.routes'); // NEW

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes); // NEW

module.exports = router;