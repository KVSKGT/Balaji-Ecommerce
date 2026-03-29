const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate } = require('../middleware/auth');

// All order routes require the user to be logged in
router.use(authenticate);

// We use POST for checkout because it creates a new entity (an Order)
router.post('/checkout', orderController.processCheckout);

// Get the user's order history
router.get('/', orderController.getMyOrders);
router.get('/my-orders', authenticate, orderController.getMyOrders);
module.exports = router;