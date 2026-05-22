const express = require('express');
const router = express.Router();

const { register, login, getMe, updateProfile, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { registerValidators, loginValidators } = require('../validators/authValidators');
const { body } = require('express-validator');

// Public routes
router.post('/register', registerValidators, validate, register);
router.post('/login', loginValidators, validate, login);

// Protected routes
router.use(protect);
router.get('/me', getMe);
router.patch('/update-profile', [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 chars'),
], validate, updateProfile);
router.patch('/change-password', [
  body('currentPassword').notEmpty().withMessage('Current password required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
    .matches(/\d/).withMessage('New password must contain a number'),
], validate, changePassword);

module.exports = router;
