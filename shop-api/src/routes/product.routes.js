const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, authorizeAdmin } = require('../middleware/auth');
const { body } = require('express-validator');
const validateRequest = require('../middleware/validate');

// Public routes (Anyone can view products)
router.get('/', productController.getAll);
router.get('/:id', productController.getOne);

// Protected Admin routes (Must be logged in AND be an admin)
// We add express-validator rules as middleware arrays here
router.post('/', 
  [authenticate, authorizeAdmin],
  [
    body('name').notEmpty().withMessage('Product name is required'),
    body('price').isFloat({ gt: 0 }).withMessage('Price must be greater than 0'),
    body('category_id').isString().isLength({ min: 36, max: 36 }).withMessage('Valid Category ID is required')
  ],
  validateRequest,
  productController.create
);

router.put('/:id', [authenticate, authorizeAdmin], productController.update);
router.delete('/:id', [authenticate, authorizeAdmin], productController.remove);

module.exports = router;