const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { authenticate } = require('../middleware/auth');
const { body } = require('express-validator');
const validateRequest = require('../middleware/validate');

// ALL cart routes require the user to be logged in
router.use(authenticate);

router.get('/', cartController.getMyCart);
router.delete('/clear', cartController.clearMyCart); // Must be above /:id so Express doesn't think "clear" is an ID

router.post('/',
  [
    body('product_id').isUUID().withMessage('Valid Product ID is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
  ],
  validateRequest,
  cartController.addItem
);

router.put('/:id',
  [
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
  ],
  validateRequest,
  cartController.updateItem
);

router.delete('/:id', cartController.removeItem);

module.exports = router;