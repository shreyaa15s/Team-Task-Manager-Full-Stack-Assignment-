const Task = require('../models/Task');
const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

// Helper: verify user has access to the task's project
const verifyProjectAccess = async (projectId, userId, userRole) => {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Project not found', 404);
  if (userRole !== 'admin' && !project.isMember(userId)) {
    throw new AppError('You do not have access to this project.', 403);
  }
  return project;
};

/**
 * @desc    Create task
 * @route   POST /api/v1/tasks
 * @access  Project Member
 */
const createTask = async (req, res, next) => {
  const { title, description, project, assignedTo, status, priority, dueDate, tags } = req.body;

  await verifyProjectAccess(project, req.user._id, req.user.role);

  const task = await Task.create({
    title, description, project,
    assignedTo: assignedTo || null,
    status: status || 'pending',
    priority: priority || 'medium',
    dueDate,
    tags,
    createdBy: req.user._id,
    activityLog: [{
      action: 'Task created',
      performedBy: req.user._id,
    }],
  });

  await task.populate('assignedTo', 'name email avatar');
  await task.populate('createdBy', 'name email avatar');
  await task.populate('project', 'title');

  sendSuccess(res, 201, 'Task created successfully', { task });
};

/**
 * @desc    Get tasks (with filters)
 * @route   GET /api/v1/tasks
 * @access  Protected
 */
const getTasks = async (req, res) => {
  const {
    project, assignedTo, status, priority,
    page = 1, limit = 20, search, overdue
  } = req.query;

  // Build filter based on role
  const filter = {};

  if (req.user.role !== 'admin') {
    // Members can only see tasks in their projects
    const memberProjects = await Project.find({
      $or: [{ createdBy: req.user._id }, { 'members.user': req.user._id }],
    }).select('_id');
    filter.project = { $in: memberProjects.map((p) => p._id) };
  }

  if (project) filter.project = project;
  if (assignedTo) filter.assignedTo = assignedTo;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) filter.title = { $regex: search, $options: 'i' };
  if (overdue === 'true') {
    filter.dueDate = { $lt: new Date() };
    filter.status = { $ne: 'completed' };
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .populate('project', 'title status')
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 }),
    Task.countDocuments(filter),
  ]);

  sendSuccess(
    res, 200, 'Tasks fetched',
    { tasks },
    { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) }
  );
};

/**
 * @desc    Get single task
 * @route   GET /api/v1/tasks/:id
 * @access  Project Member
 */
const getTask = async (req, res, next) => {
  const task = await Task.findById(req.params.id)
    .populate('assignedTo', 'name email avatar')
    .populate('createdBy', 'name email avatar')
    .populate('project', 'title status members createdBy')
    .populate('activityLog.performedBy', 'name avatar');

  if (!task) return next(new AppError('Task not found', 404));

  if (req.user.role !== 'admin' && !task.project.isMember(req.user._id)) {
    return next(new AppError('You do not have access to this task.', 403));
  }

  sendSuccess(res, 200, 'Task fetched', { task });
};

/**
 * @desc    Update task
 * @route   PATCH /api/v1/tasks/:id
 * @access  Project Member (assignee or project admin)
 */
const updateTask = async (req, res, next) => {
  const task = await Task.findById(req.params.id).populate('project');
  if (!task) return next(new AppError('Task not found', 404));

  if (req.user.role !== 'admin' && !task.project.isMember(req.user._id)) {
    return next(new AppError('Access denied.', 403));
  }

  const allowedFields = ['title', 'description', 'status', 'priority', 'assignedTo', 'dueDate', 'tags'];
  const changes = [];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined && String(task[field]) !== String(req.body[field])) {
      changes.push(`${field} changed to "${req.body[field]}"`);
      task[field] = req.body[field];
    }
  });

  if (changes.length > 0) {
    task.activityLog.push({
      action: changes.join('; '),
      performedBy: req.user._id,
    });
  }

  await task.save();
  await task.populate('assignedTo', 'name email avatar');
  await task.populate('createdBy', 'name email avatar');

  sendSuccess(res, 200, 'Task updated', { task });
};

/**
 * @desc    Delete task
 * @route   DELETE /api/v1/tasks/:id
 * @access  Project Admin / Task Creator
 */
const deleteTask = async (req, res, next) => {
  const task = await Task.findById(req.params.id).populate('project');
  if (!task) return next(new AppError('Task not found', 404));

  const isCreator = task.createdBy.toString() === req.user._id.toString();
  const isProjectAdmin = task.project.isAdmin(req.user._id);

  if (req.user.role !== 'admin' && !isCreator && !isProjectAdmin) {
    return next(new AppError('Only the task creator or project admin can delete this task.', 403));
  }

  await task.deleteOne();
  sendSuccess(res, 200, 'Task deleted successfully', {});
};

/**
 * @desc    Get tasks assigned to current user
 * @route   GET /api/v1/tasks/my-tasks
 * @access  Protected
 */
const getMyTasks = async (req, res) => {
  const { status, priority, page = 1, limit = 20 } = req.query;

  const filter = { assignedTo: req.user._id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  const skip = (Number(page) - 1) * Number(limit);
  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate('project', 'title status')
      .populate('createdBy', 'name avatar')
      .skip(skip)
      .limit(Number(limit))
      .sort({ dueDate: 1, createdAt: -1 }),
    Task.countDocuments(filter),
  ]);

  sendSuccess(
    res, 200, 'My tasks fetched',
    { tasks },
    { total, page: Number(page), limit: Number(limit) }
  );
};

module.exports = { createTask, getTasks, getTask, updateTask, deleteTask, getMyTasks };
