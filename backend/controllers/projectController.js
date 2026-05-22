const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * @desc    Create project
 * @route   POST /api/v1/projects
 * @access  Admin
 */
const createProject = async (req, res, next) => {
  const { title, description, status, priority, dueDate, tags } = req.body;

  const project = await Project.create({
    title,
    description,
    status,
    priority,
    dueDate,
    tags,
    createdBy: req.user._id,
    // Creator is automatically an admin member
    members: [{ user: req.user._id, role: 'admin' }],
  });

  await project.populate('createdBy', 'name email avatar');

  sendSuccess(res, 201, 'Project created successfully', { project });
};

/**
 * @desc    Get all projects accessible by current user
 * @route   GET /api/v1/projects
 * @access  Protected
 */
const getProjects = async (req, res) => {
  const { page = 1, limit = 10, status, search } = req.query;

  // Admins see all projects; members see only their projects
  const filter =
    req.user.role === 'admin'
      ? {}
      : { $or: [{ createdBy: req.user._id }, { 'members.user': req.user._id }] };

  if (status) filter.status = status;
  if (search) filter.title = { $regex: search, $options: 'i' };

  const skip = (Number(page) - 1) * Number(limit);
  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate('createdBy', 'name email avatar')
      .populate('members.user', 'name email avatar')
      .populate('taskCount')
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 }),
    Project.countDocuments(filter),
  ]);

  sendSuccess(
    res, 200, 'Projects fetched',
    { projects },
    { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) }
  );
};

/**
 * @desc    Get single project
 * @route   GET /api/v1/projects/:id
 * @access  Protected (must be member)
 */
const getProject = async (req, res, next) => {
  const project = await Project.findById(req.params.id)
    .populate('createdBy', 'name email avatar')
    .populate('members.user', 'name email avatar role');

  if (!project) return next(new AppError('Project not found', 404));

  // Access guard: admin can see all; members must belong
  if (req.user.role !== 'admin' && !project.isMember(req.user._id)) {
    return next(new AppError('You do not have access to this project.', 403));
  }

  // Fetch task summary for this project
  const taskSummary = await Task.aggregate([
    { $match: { project: project._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  sendSuccess(res, 200, 'Project fetched', { project, taskSummary });
};

/**
 * @desc    Update project
 * @route   PATCH /api/v1/projects/:id
 * @access  Project Admin
 */
const updateProject = async (req, res, next) => {
  const project = await Project.findById(req.params.id);
  if (!project) return next(new AppError('Project not found', 404));

  if (req.user.role !== 'admin' && !project.isAdmin(req.user._id)) {
    return next(new AppError('Only project admins can update this project.', 403));
  }

  const allowedFields = ['title', 'description', 'status', 'priority', 'dueDate', 'tags'];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) project[field] = req.body[field];
  });

  await project.save();
  await project.populate('createdBy', 'name email avatar');
  await project.populate('members.user', 'name email avatar');

  sendSuccess(res, 200, 'Project updated', { project });
};

/**
 * @desc    Delete project (and all its tasks)
 * @route   DELETE /api/v1/projects/:id
 * @access  Project Admin / Global Admin
 */
const deleteProject = async (req, res, next) => {
  const project = await Project.findById(req.params.id);
  if (!project) return next(new AppError('Project not found', 404));

  if (req.user.role !== 'admin' && !project.isAdmin(req.user._id)) {
    return next(new AppError('Only admins can delete this project.', 403));
  }

  // Cascade delete tasks
  await Task.deleteMany({ project: project._id });
  await project.deleteOne();

  sendSuccess(res, 200, 'Project deleted successfully', {});
};

/**
 * @desc    Add member to project
 * @route   POST /api/v1/projects/:id/members
 * @access  Project Admin
 */
const addMember = async (req, res, next) => {
  const { userId, role = 'member' } = req.body;

  const project = await Project.findById(req.params.id);
  if (!project) return next(new AppError('Project not found', 404));

  if (req.user.role !== 'admin' && !project.isAdmin(req.user._id)) {
    return next(new AppError('Only project admins can add members.', 403));
  }

  const userToAdd = await User.findById(userId);
  if (!userToAdd) return next(new AppError('User not found', 404));

  const alreadyMember = project.members.some((m) => m.user.toString() === userId);
  if (alreadyMember) return next(new AppError('User is already a member of this project.', 409));

  project.members.push({ user: userId, role });
  await project.save();
  await project.populate('members.user', 'name email avatar');

  sendSuccess(res, 200, 'Member added to project', { project });
};

/**
 * @desc    Remove member from project
 * @route   DELETE /api/v1/projects/:id/members/:userId
 * @access  Project Admin
 */
const removeMember = async (req, res, next) => {
  const project = await Project.findById(req.params.id);
  if (!project) return next(new AppError('Project not found', 404));

  if (req.user.role !== 'admin' && !project.isAdmin(req.user._id)) {
    return next(new AppError('Only project admins can remove members.', 403));
  }

  if (project.createdBy.toString() === req.params.userId) {
    return next(new AppError('Cannot remove the project creator.', 400));
  }

  const initialLength = project.members.length;
  project.members = project.members.filter(
    (m) => m.user.toString() !== req.params.userId
  );

  if (project.members.length === initialLength) {
    return next(new AppError('Member not found in project.', 404));
  }

  await project.save();
  sendSuccess(res, 200, 'Member removed from project', {});
};

/**
 * @desc    Get project statistics
 * @route   GET /api/v1/projects/:id/stats
 * @access  Project Member
 */
const getProjectStats = async (req, res, next) => {
  const project = await Project.findById(req.params.id);
  if (!project) return next(new AppError('Project not found', 404));

  if (req.user.role !== 'admin' && !project.isMember(req.user._id)) {
    return next(new AppError('Access denied.', 403));
  }

  const [statusStats, priorityStats, overdueCount] = await Promise.all([
    Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Task.countDocuments({
      project: project._id,
      status: { $ne: 'completed' },
      dueDate: { $lt: new Date() },
    }),
  ]);

  sendSuccess(res, 200, 'Project stats fetched', { statusStats, priorityStats, overdueCount });
};

module.exports = {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  getProjectStats,
};
