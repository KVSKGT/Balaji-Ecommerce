const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');

// 1. Import 'authenticate' instead of 'protect'
// Make sure the path matches your actual file name (auth.js)
const { authenticate } = require('../middleware/auth'); 

// 2. Use 'authenticate' in your routes
// Also, double-check that your controller functions are named startCheckout and capturePayment
router.post('/create-payment', authenticate, paymentController.startCheckout);
router.post('/capture-payment', authenticate, paymentController.capturePayment);

module.exports = router;