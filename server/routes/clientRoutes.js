const express = require('express');
const { body } = require('express-validator');
const clientController = require('../controllers/clientController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { createImageUploader } = require('../middleware/uploadMiddleware');
const { handleValidationErrors } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('client'));

router.get('/me', clientController.getMyProfile);

router.put(
  '/me',
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters.'),
    body('email')
      .optional()
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.'),
    body('phone')
      .optional()
      .trim()
      .matches(/^[+\d\s()-]{7,20}$/)
      .withMessage('Please enter a valid phone number.'),
    body('location')
      .optional()
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage('Location must be between 2 and 120 characters.'),
  ],
  handleValidationErrors,
  clientController.updateMyProfile
);

router.post(
  '/me/profile-image',
  ...createImageUploader('profiles', 'image'),
  clientController.uploadMyProfileImage
);

router.get('/me/dashboard', clientController.getMyDashboard);

module.exports = router;
