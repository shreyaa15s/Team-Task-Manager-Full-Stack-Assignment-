const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/v1/dashboard
 * @access  Protected
 */
const getDashboardStats = async (req, res) => {
  const userId = req.user._id;
  const isAdmin = req.user.role === 'admin';
  const now = new Date();

  // Determine scope: admins see everything, members see their data
  let projectFilter = {};
  let taskFilter = {};

  if (!isAdmin) {
    const memberProjects = await Project.find({
      $or: [{ createdBy: userId }, { 'members.user': userId }],
    }).select('_id');
    const projectIds = memberProjects.map((p) => p._id);
    projectFilter = { _id: { $in: projectIds } };
    taskFilter = { project: { $in: projectIds } };
  }

  // Run all aggregations in parallel for performance
  const [
    totalProjects,
    activeProjects,
    totalTasks,
    completedTasks,
    inProgressTasks,
    pendingTasks,
    overdueTasks,
    tasksByPriority,
    recentTasks,
    upcomingTasks,
    totalUsers,
    taskCompletionTrend,
  ] = await Promise.all([
    // Project counts
    Project.countDocuments(projectFilter),
    Project.countDocuments({ ...projectFilter, status: 'active' }),

    // Task counts
    Task.countDocuments(taskFilter),
    Task.countDocuments({ ...taskFilter, status: 'completed' }),
    Task.countDocuments({ ...taskFilter, status: 'in-progress' }),
    Task.countDocuments({ ...taskFilter, status: 'pending' }),
    Task.countDocuments({ ...taskFilter, status: { $ne: 'completed' }, dueDate: { $lt: now } }),

    // Tasks by priority
    Task.aggregate([
      { $match: taskFilter },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),

    // Recent tasks (last 5)
    Task.find(taskFilter)
      .populate('assignedTo', 'name avatar')
      .populate('project', 'title')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title status priority dueDate createdAt'),

    // Upcoming tasks due in next 7 days
    Task.find({
      ...taskFilter,
      status: { $ne: 'completed' },
      dueDate: { $gte: now, $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
    })
      .populate('assignedTo', 'name avatar')
      .populate('project', 'title')
      .sort({ dueDate: 1 })
      .limit(5)
      .select('title status priority dueDate'),

    // Total users (admin only)
    isAdmin ? User.countDocuments({ isActive: true }) : Promise.resolve(null),

    // Completion trend: tasks completed per day (last 7 days)
    Task.aggregate([
      {
        $match: {
          ...taskFilter,
          status: 'completed',
          completedAt: { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const completionRate = totalTasks > 0
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  const stats = {
    projects: { total: totalProjects, active: activeProjects },
    tasks: {
      total: totalTasks,
      completed: completedTasks,
      inProgress: inProgressTasks,
      pending: pendingTasks,
      overdue: overdueTasks,
      completionRate,
    },
    tasksByPriority,
    recentTasks,
    upcomingTasks,
    taskCompletionTrend,
  };

  if (isAdmin) stats.totalUsers = totalUsers;

  sendSuccess(res, 200, 'Dashboard stats fetched', { stats });
};

/**
 * @desc    Get activity feed for the authenticated user
 * @route   GET /api/v1/dashboard/activity
 * @access  Protected
 */
const getActivityFeed = async (req, res) => {
  const { limit = 20 } = req.query;
  const userId = req.user._id;
  const isAdmin = req.user.role === 'admin';

  let taskFilter = {};
  if (!isAdmin) {
    const memberProjects = await Project.find({
      $or: [{ createdBy: userId }, { 'members.user': userId }],
    }).select('_id');
    taskFilter = { project: { $in: memberProjects.map((p) => p._id) } };
  }

  // Flatten activity logs from tasks
  const tasks = await Task.find(taskFilter)
    .select('title activityLog project')
    .populate('activityLog.performedBy', 'name avatar')
    .populate('project', 'title')
    .sort({ updatedAt: -1 })
    .limit(50);

  // Flatten and sort all activity entries
  const activities = [];
  tasks.forEach((task) => {
    task.activityLog.forEach((log) => {
      activities.push({
        taskId: task._id,
        taskTitle: task.title,
        projectTitle: task.project?.title,
        action: log.action,
        performedBy: log.performedBy,
        timestamp: log.timestamp,
      });
    });
  });

  activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const feed = activities.slice(0, Number(limit));

  sendSuccess(res, 200, 'Activity feed fetched', { activities: feed });
};

module.exports = { getDashboardStats, getActivityFeed };
