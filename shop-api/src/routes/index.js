const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const productRoutes = require('./product.routes'); // NEW

router.use('/auth', authRoutes);
router.use('/products', productRoutes); // NEW

module.exports = router;