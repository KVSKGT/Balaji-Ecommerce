const { validationResult } = require('express-validator');

// This wrapper intercepts the request, checks for validation errors, and returns a 400 if it fails
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ status: 'error', errors: errors.array() });
  }
  next();
};

module.exports = validateRequest;