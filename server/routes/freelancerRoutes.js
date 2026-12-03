const express = require('express');
const { body } = require('express-validator');
const freelancerController = require('../controllers/freelancerController');
const skillController = require('../controllers/skillController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { createImageUploader } = require('../middleware/uploadMiddleware');
const { handleValidationErrors } = require('../middleware/validationMiddleware');

const router = express.Router();

// Public discovery routes
router.get('/', freelancerController.listPublicFreelancers);
router.get('/featured', freelancerController.getFeaturedFreelancers);

// Authenticated Freelancer self-management routes (must precede /:id)
router.get('/me', authenticate, authorizeRoles('freelancer'), freelancerController.getMyProfile);
router.put(
  '/me',
  authenticate,
  authorizeRoles('freelancer'),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters.'),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage('Professional title must be between 2 and 120 characters.'),
    body('email')
      .optional()
      .trim()
      .isEmail()
      .withMessage('Please provide a valid email address.'),
    body('phone')
      .optional()
      .trim()
      .matches(/^[+\d\s()-]{7,20}$/)
      .withMessage('Please provide a valid phone number.'),
    body('location')
      .optional()
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage('Location must be between 2 and 120 characters.'),
    body('experienceYears')
      .optional()
      .isInt({ min: 0, max: 60 })
      .withMessage('Years of experience must be between 0 and 60.'),
    body('availability')
      .optional()
      .isIn(['Available', 'Busy', 'Unavailable'])
      .withMessage('Availability must be Available, Busy, or Unavailable.'),
  ],
  handleValidationErrors,
  freelancerController.updateMyProfile
);

router.post(
  '/me/profile-image',
  authenticate,
  authorizeRoles('freelancer'),
  ...createImageUploader('profiles', 'image'),
  freelancerController.uploadMyProfileImage
);

router.post(
  '/me/cover-image',
  authenticate,
  authorizeRoles('freelancer'),
  ...createImageUploader('covers', 'image'),
  freelancerController.uploadMyCoverImage
);

router.get(
  '/me/dashboard',
  authenticate,
  authorizeRoles('freelancer'),
  freelancerController.getMyDashboard
);

// Freelancer skills management
router.get(
  '/me/skills',
  authenticate,
  authorizeRoles('freelancer'),
  skillController.getMySkills
);

router.post(
  '/me/skills',
  authenticate,
  authorizeRoles('freelancer'),
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage('Skill name must be between 2 and 60 characters.'),
    body('level')
      .optional()
      .isIn(['Beginner', 'Intermediate', 'Advanced', 'Expert'])
      .withMessage('Invalid proficiency level.'),
  ],
  handleValidationErrors,
  skillController.addMySkill
);

router.put(
  '/me/skills/:id',
  authenticate,
  authorizeRoles('freelancer'),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage('Skill name must be between 2 and 60 characters.'),
    body('level')
      .optional()
      .isIn(['Beginner', 'Intermediate', 'Advanced', 'Expert'])
      .withMessage('Invalid proficiency level.'),
  ],
  handleValidationErrors,
  skillController.updateMySkill
);

router.delete(
  '/me/skills/:id',
  authenticate,
  authorizeRoles('freelancer'),
  skillController.deleteMySkill
);

// Public single profile & portfolios
router.get('/:id', freelancerController.getPublicFreelancerById);
router.get('/:id/portfolios', freelancerController.getPublicFreelancerPortfolios);

// Protected direct contact details (active clients only)
router.get(
  '/:id/contact',
  authenticate,
  authorizeRoles('client'),
  freelancerController.getFreelancerContact
);

module.exports = router;
