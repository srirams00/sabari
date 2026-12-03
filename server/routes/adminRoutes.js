const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const categoryController = require('../controllers/categoryController');
const contactController = require('../controllers/contactController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { handleValidationErrors } = require('../middleware/validationMiddleware');

const router = express.Router();

// Every admin route requires authenticated active admin role
router.use(authenticate, authorizeRoles('admin'));

router.get('/dashboard', adminController.getDashboardStats);

router.put(
  '/profile',
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters.'),
    body('email')
      .optional()
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.'),
  ],
  handleValidationErrors,
  adminController.updateAdminProfile
);

// Freelancer moderation
router.get('/freelancers', adminController.listFreelancers);
router.get('/freelancers/:id', adminController.getFreelancerDetails);
router.patch('/freelancers/:id/status', adminController.updateFreelancerStatus);
router.delete('/freelancers/:id', adminController.deleteFreelancer);

// Client moderation
router.get('/clients', adminController.listClients);
router.get('/clients/:id', adminController.getClientDetails);
router.patch('/clients/:id/status', adminController.updateClientStatus);
router.delete('/clients/:id', adminController.deleteClient);

// Portfolio moderation
router.get('/portfolios', adminController.listPortfolios);
router.get('/portfolios/:id', adminController.getPortfolioDetails);
router.delete('/portfolios/:id', adminController.deletePortfolio);

// Category management
router.post(
  '/categories',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Category name must be between 2 and 80 characters.'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Description cannot exceed 500 characters.'),
  ],
  handleValidationErrors,
  categoryController.createCategory
);

router.put(
  '/categories/:id',
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Category name must be between 2 and 80 characters.'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Description cannot exceed 500 characters.'),
  ],
  handleValidationErrors,
  categoryController.updateCategory
);

router.delete('/categories/:id', categoryController.deleteCategory);

// Contact messages management
router.get('/contact-messages', contactController.listContactMessages);
router.patch('/contact-messages/:id/status', contactController.updateContactMessageStatus);
router.delete('/contact-messages/:id', contactController.deleteContactMessage);

module.exports = router;
