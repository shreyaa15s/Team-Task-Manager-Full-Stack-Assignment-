const express = require('express');
const router = express.Router();

const { getAllUsers, getUserById, deactivateUser, searchUsers } = require('../controllers/userController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);

router.get('/search', searchUsers);
router.get('/', restrictTo('admin'), getAllUsers);
router.get('/:id', getUserById);
router.patch('/:id/deactivate', restrictTo('admin'), deactivateUser);

module.exports = router;
