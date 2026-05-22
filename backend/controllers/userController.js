const User = require('../models/User');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * @desc    Get all users (Admin only)
 * @route   GET /api/v1/users
 * @access  Admin
 */
const getAllUsers = async (req, res) => {
  const { page = 1, limit = 20, search, role } = req.query;

  const filter = { isActive: true };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }
  if (role) filter.role = role;

  const skip = (Number(page) - 1) * Number(limit);
  const [users, total] = await Promise.all([
    User.find(filter).select('-password').skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);

  sendSuccess(
    res, 200, 'Users fetched',
    { users },
    { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) }
  );
};

/**
 * @desc    Get a user by ID
 * @route   GET /api/v1/users/:id
 * @access  Protected
 */
const getUserById = async (req, res, next) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) return next(new AppError('User not found', 404));

  sendSuccess(res, 200, 'User fetched', { user });
};

/**
 * @desc    Deactivate a user (Admin only)
 * @route   PATCH /api/v1/users/:id/deactivate
 * @access  Admin
 */
const deactivateUser = async (req, res, next) => {
  if (req.params.id === req.user._id.toString()) {
    return next(new AppError('You cannot deactivate your own account.', 400));
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!user) return next(new AppError('User not found', 404));

  sendSuccess(res, 200, 'User deactivated', { user });
};

/**
 * @desc    Search users (for adding to projects/tasks)
 * @route   GET /api/v1/users/search
 * @access  Protected
 */
const searchUsers = async (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 2) {
    return sendSuccess(res, 200, 'Users fetched', { users: [] });
  }

  const users = await User.find({
    isActive: true,
    $or: [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
    ],
  })
    .select('_id name email avatar role')
    .limit(10);

  sendSuccess(res, 200, 'Users fetched', { users });
};

module.exports = { getAllUsers, getUserById, deactivateUser, searchUsers };
