const express = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validationMiddleware');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 500 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});

const commonRegistrationValidation = [
  body(['name', 'full_name'])
    .custom((_, { req }) => {
      const val = String(req.body.name || req.body.full_name || '').trim();
      if (val.length < 2 || val.length > 100) {
        throw new Error('Full name must be between 2 and 100 characters.');
      }
      return true;
    }),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail(),
  body('phone')
    .trim()
    .matches(/^[+\d\s()-]{7,20}$/)
    .withMessage('Please enter a valid phone number.'),
  body('location')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Location must be between 2 and 120 characters.'),
  body('password')
    .isLength({ min: 6, max: 128 })
    .withMessage('Password must be at least 6 characters long.'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match.');
    }
    return true;
  }),
];

router.get('/csrf-token', authController.issueCsrfToken);

router.post(
  '/register/freelancer',
  authLimiter,
  [
    ...commonRegistrationValidation,
    body(['category', 'categoryId']).custom((_, { req }) => {
      const cat = req.body.categoryId || req.body.category;
      if (!cat || !String(cat).trim()) {
        throw new Error('Please select a professional category.');
      }
      return true;
    }),
  ],
  handleValidationErrors,
  authController.registerFreelancer
);

router.post(
  '/register/client',
  authLimiter,
  commonRegistrationValidation,
  handleValidationErrors,
  authController.registerClient
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidationErrors,
  authController.login
);

router.post(
  '/admin/login',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('Please enter a valid administrator email.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidationErrors,
  authController.adminLogin
);

router.get('/me', authenticate, authController.getMe);

router.post('/logout', authController.logout);

router.put(
  '/change-password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 6, max: 128 })
      .withMessage('New password must be at least 6 characters long.'),
    body('confirmPassword').optional().custom((value, { req }) => {
      if (value !== undefined && value !== req.body.newPassword) {
        throw new Error('New passwords do not match.');
      }
      return true;
    }),
  ],
  handleValidationErrors,
  authController.changePassword
);

module.exports = router;
