const express = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const contactController = require('../controllers/contactController');
const { handleValidationErrors } = require('../middleware/validationMiddleware');

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 500 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many contact submissions. Please wait a few minutes and try again.',
  },
});

router.post(
  '/',
  contactLimiter,
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Please enter your full name (2–100 characters).'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.')
      .normalizeEmail(),
    body('subject')
      .trim()
      .isLength({ min: 3, max: 150 })
      .withMessage('Subject must be between 3 and 150 characters.'),
    body('message')
      .trim()
      .isLength({ min: 10, max: 3000 })
      .withMessage('Message must be between 10 and 3000 characters.'),
  ],
  handleValidationErrors,
  contactController.submitContactMessage
);

module.exports = router;
