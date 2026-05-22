const User = require('../models/User');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * @desc    Register a new user
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  const { name, email, password, role } = req.body;

  // Check for duplicate email
  const existing = await User.findOne({ email });
  if (existing) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({ name, email, password, role });
  const token = user.generateJWT();

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  sendSuccess(res, 201, 'Account created successfully', {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    },
  });
};

/**
 * @desc    Login user
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  const { email, password } = req.body;

  // Fetch user WITH password (select: false on schema)
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (!user.isActive) {
    return next(new AppError('Your account is deactivated. Contact support.', 403));
  }

  const token = user.generateJWT();
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  sendSuccess(res, 200, 'Login successful', {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    },
  });
};

/**
 * @desc    Get current logged-in user
 * @route   GET /api/v1/auth/me
 * @access  Protected
 */
const getMe = async (req, res) => {
  sendSuccess(res, 200, 'User profile fetched', {
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      avatar: req.user.avatar,
      lastLogin: req.user.lastLogin,
      createdAt: req.user.createdAt,
    },
  });
};

/**
 * @desc    Update current user profile
 * @route   PATCH /api/v1/auth/update-profile
 * @access  Protected
 */
const updateProfile = async (req, res, next) => {
  const { name } = req.body;

  // Never allow password or role update through this route
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { name },
    { new: true, runValidators: true }
  );

  sendSuccess(res, 200, 'Profile updated', {
    user: {
      id: updated._id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      avatar: updated.avatar,
    },
  });
};

/**
 * @desc    Change password
 * @route   PATCH /api/v1/auth/change-password
 * @access  Protected
 */
const changePassword = async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  user.password = newPassword;
  await user.save();

  const token = user.generateJWT();
  sendSuccess(res, 200, 'Password updated successfully', { token });
};

module.exports = { register, login, getMe, updateProfile, changePassword };
