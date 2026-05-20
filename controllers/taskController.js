import asyncHandler from '../utils/asyncHandler.js';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import Comment from '../models/Comment.js';
import ActivityLog from '../models/ActivityLog.js';

export const getProjectTasks = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;

  const project = await Project.findById(projectId);
  if (!project) {
    res.status(404);
    return next(new Error('Project not found'));
  }

  const isMember = project.members.includes(req.user._id);
  if (req.user.role !== 'admin' && !isMember) {
    res.status(403);
    return next(new Error('Access denied to this project\'s tasks'));
  }

  const tasks = await Task.find({ project: projectId })
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .sort({ createdAt: -1 });

  res.status(200).json(tasks);
});

export const createProjectTask = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;
  const { title, description, priority, dueDate, assignedTo, status } = req.body;

  if (!title || !dueDate || !assignedTo) {
    res.status(400);
    return next(new Error('Please include title, dueDate, and assignedTo'));
  }

  const project = await Project.findById(projectId);
  if (!project) {
    res.status(404);
    return next(new Error('Project not found'));
  }

  if (!project.members.includes(assignedTo)) {
    res.status(400);
    return next(new Error('Assigned user must be a member of this project'));
  }

  const task = await Task.create({
    title,
    description: description || '',
    priority: priority || 'Medium',
    status: status || 'Todo',
    dueDate,
    assignedTo,
    project: projectId,
    createdBy: req.user._id,
  });

  await ActivityLog.create({
    text: `created the task "${task.title}"`,
    user: req.user._id,
    project: projectId,
  });

  const populatedTask = await Task.findById(task._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

  res.status(201).json(populatedTask);
});

export const updateTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    res.status(404);
    return next(new Error('Task not found'));
  }

  const project = await Project.findById(task.project);
  if (!project) {
    res.status(404);
    return next(new Error('Parent project not found'));
  }

  const isMember = project.members.includes(req.user._id);
  const oldStatus = task.status;

  if (req.user.role === 'admin') {
    const { title, description, priority, status, dueDate, assignedTo } = req.body;

    task.title = title || task.title;
    task.description = description !== undefined ? description : task.description;
    task.priority = priority || task.priority;
    task.status = status || task.status;
    task.dueDate = dueDate || task.dueDate;

    if (assignedTo) {
      if (!project.members.includes(assignedTo)) {
        res.status(400);
        return next(new Error('Assigned user must be a member of this project'));
      }
      task.assignedTo = assignedTo;
    }
  } else {
    if (!isMember) {
      res.status(403);
      return next(new Error('Access denied. You are not a member of this project'));
    }

    const { status } = req.body;
    if (!status) {
      res.status(400);
      return next(new Error('Members can only update task status'));
    }

    task.status = status;
  }

  const updatedTask = await task.save();

  if (oldStatus !== updatedTask.status) {
    await ActivityLog.create({
      text: `moved task "${updatedTask.title}" to "${updatedTask.status}"`,
      user: req.user._id,
      project: updatedTask.project,
    });
  } else {
    await ActivityLog.create({
      text: `updated task "${updatedTask.title}"`,
      user: req.user._id,
      project: updatedTask.project,
    });
  }

  const populatedTask = await Task.findById(updatedTask._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

  res.status(200).json(populatedTask);
});

export const deleteTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    res.status(404);
    return next(new Error('Task not found'));
  }

  await Comment.deleteMany({ task: task._id });
  await Task.deleteOne({ _id: task._id });

  res.status(200).json({ message: 'Task and comments deleted successfully' });
});
