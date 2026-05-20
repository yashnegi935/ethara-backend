import asyncHandler from '../utils/asyncHandler.js';
import Comment from '../models/Comment.js';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import ActivityLog from '../models/ActivityLog.js';

export const getTaskComments = asyncHandler(async (req, res, next) => {
  const { taskId } = req.params;

  const task = await Task.findById(taskId);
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
  if (req.user.role !== 'admin' && !isMember) {
    res.status(403);
    return next(new Error('Access denied. You are not a member of this project'));
  }

  const comments = await Comment.find({ task: taskId })
    .populate('author', 'name email role')
    .sort({ createdAt: 1 });

  res.status(200).json(comments);
});

export const createTaskComment = asyncHandler(async (req, res, next) => {
  const { taskId } = req.params;
  const { text } = req.body;

  if (!text) {
    res.status(400);
    return next(new Error('Comment text is required'));
  }

  const task = await Task.findById(taskId);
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
  if (req.user.role !== 'admin' && !isMember) {
    res.status(403);
    return next(new Error('Access denied. You are not a member of this project'));
  }

  const comment = await Comment.create({
    text,
    task: taskId,
    author: req.user._id,
  });

  task.comments.push(comment._id);
  await task.save();

  await ActivityLog.create({
    text: `commented on task "${task.title}"`,
    user: req.user._id,
    project: task.project,
  });

  const populatedComment = await Comment.findById(comment._id).populate(
    'author',
    'name email role'
  );

  res.status(201).json(populatedComment);
});
