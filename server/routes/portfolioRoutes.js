const express = require('express');
const { body } = require('express-validator');
const portfolioController = require('../controllers/portfolioController');
const { authenticate, optionalAuthenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { createImageUploader } = require('../middleware/uploadMiddleware');
const { handleValidationErrors } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get(
  '/me',
  authenticate,
  authorizeRoles('freelancer'),
  portfolioController.getMyPortfolios
);

router.post(
  '/',
  authenticate,
  authorizeRoles('freelancer'),
  ...createImageUploader('portfolios', 'image'),
  [
    body('title')
      .trim()
      .isLength({ min: 3, max: 140 })
      .withMessage('Project title must be between 3 and 140 characters.'),
    body('description')
      .trim()
      .isLength({ min: 15, max: 3000 })
      .withMessage('Project description must be at least 15 characters.'),
    body(['category', 'categoryId']).custom((_, { req }) => {
      if (!req.body.category && !req.body.categoryId) {
        throw new Error('Please select a project category.');
      }
      return true;
    }),
  ],
  handleValidationErrors,
  portfolioController.createPortfolio
);

router.get('/:id', optionalAuthenticate, portfolioController.getPortfolioById);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('freelancer'),
  ...createImageUploader('portfolios', 'image'),
  [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 3, max: 140 })
      .withMessage('Project title must be between 3 and 140 characters.'),
    body('description')
      .optional()
      .trim()
      .isLength({ min: 15, max: 3000 })
      .withMessage('Project description must be at least 15 characters.'),
  ],
  handleValidationErrors,
  portfolioController.updatePortfolio
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('freelancer'),
  portfolioController.deletePortfolio
);

module.exports = router;
