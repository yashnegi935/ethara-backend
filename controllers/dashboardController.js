import asyncHandler from '../utils/asyncHandler.js';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import ActivityLog from '../models/ActivityLog.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const role = req.user.role;
  const now = new Date();

  let projectCount = 0;
  let activeProjectsCount = 0;
  let taskFilter = {};

  if (role === 'admin') {
    projectCount = await Project.countDocuments({});
    activeProjectsCount = await Project.countDocuments({ status: { $ne: 'Completed' } });
    taskFilter = {};
  } else {
    const memberProjects = await Project.find({ members: userId });
    projectCount = memberProjects.length;
    activeProjectsCount = memberProjects.filter((p) => p.status !== 'Completed').length;
    taskFilter = { assignedTo: userId };
  }

  const tasks = await Task.find(taskFilter);
  
  const statusCounts = {
    'Todo': 0,
    'In Progress': 0,
    'Review': 0,
    'Completed': 0,
  };

  const priorityCounts = {
    'Low': 0,
    'Medium': 0,
    'High': 0,
    'Urgent': 0,
  };

  let overdueCount = 0;
  let pendingCount = 0;
  const overdueTasks = [];
  const upcomingTasks = [];

  tasks.forEach((task) => {
    if (statusCounts[task.status] !== undefined) {
      statusCounts[task.status]++;
    }

    if (priorityCounts[task.priority] !== undefined) {
      priorityCounts[task.priority]++;
    }

    if (task.status !== 'Completed') {
      pendingCount++;
      if (new Date(task.dueDate) < now) {
        overdueCount++;
        overdueTasks.push(task);
      } else {
        upcomingTasks.push(task);
      }
    }
  });

  upcomingTasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  const nextTasks = upcomingTasks.slice(0, 5);

  const populateOptions = [
    { path: 'project', select: 'title' },
    { path: 'assignedTo', select: 'name email avatar' },
  ];

  const overduePopulated = await Task.populate(overdueTasks, populateOptions);
  const nextPopulated = await Task.populate(nextTasks, populateOptions);

  const recentActivity = await ActivityLog.find({})
    .populate('user', 'name email avatar')
    .sort({ createdAt: -1 })
    .limit(10);

  const productivityAnalytics = [
    { name: 'Todo', count: statusCounts['Todo'] },
    { name: 'In Progress', count: statusCounts['In Progress'] },
    { name: 'Review', count: statusCounts['Review'] },
    { name: 'Completed', count: statusCounts['Completed'] },
  ];

  const priorityAnalytics = [
    { name: 'Low', count: priorityCounts['Low'] },
    { name: 'Medium', count: priorityCounts['Medium'] },
    { name: 'High', count: priorityCounts['High'] },
    { name: 'Urgent', count: priorityCounts['Urgent'] },
  ];

  res.status(200).json({
    projectsCount: projectCount,
    activeProjectsCount,
    totalTasksCount: tasks.length,
    pendingTasksCount: pendingCount,
    statusCounts,
    priorityCounts,
    overdueCount,
    overdueTasks: overduePopulated,
    upcomingTasks: nextPopulated,
    recentActivity,
    productivityAnalytics,
    priorityAnalytics,
  });
});
