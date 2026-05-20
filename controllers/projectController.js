import asyncHandler from '../utils/asyncHandler.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';

export const getProjects = asyncHandler(async (req, res) => {
  let projects;

  if (req.user.role === 'admin') {
    projects = await Project.find({})
      .populate('createdBy', 'name email role')
      .populate('members', 'name email role');
  } else {
    projects = await Project.find({
      members: req.user._id,
    })
      .populate('createdBy', 'name email role')
      .populate('members', 'name email role');
  }

  res.status(200).json(projects);
});

export const createProject = asyncHandler(async (req, res, next) => {
  const { title, description, members, dueDate, status, progress } = req.body;

  if (!title) {
    res.status(400);
    return next(new Error('Project title is required'));
  }

  if (!dueDate) {
    res.status(400);
    return next(new Error('Project due date is required'));
  }

  const memberList = members || [];
  if (!memberList.includes(req.user._id.toString())) {
    memberList.push(req.user._id);
  }

  const project = await Project.create({
    title,
    description: description || '',
    createdBy: req.user._id,
    members: memberList,
    dueDate,
    status: status || 'Planning',
    progress: progress || 0,
  });

  await ActivityLog.create({
    text: `created the project "${project.title}"`,
    user: req.user._id,
    project: project._id,
  });

  const populatedProject = await Project.findById(project._id)
    .populate('createdBy', 'name email role')
    .populate('members', 'name email role');

  res.status(201).json(populatedProject);
});

export const getProjectById = asyncHandler(async (req, res, next) => {
  const project = await Project.findById(req.params.id)
    .populate('createdBy', 'name email role')
    .populate('members', 'name email role');

  if (!project) {
    res.status(404);
    return next(new Error('Project not found'));
  }

  const isMember = project.members.some(
    (m) => m._id.toString() === req.user._id.toString()
  );

  if (req.user.role !== 'admin' && !isMember) {
    res.status(403);
    return next(new Error('Access denied to this project'));
  }

  res.status(200).json(project);
});

export const updateProject = asyncHandler(async (req, res, next) => {
  const { title, description, members, dueDate, status, progress } = req.body;

  const project = await Project.findById(req.params.id);

  if (!project) {
    res.status(404);
    return next(new Error('Project not found'));
  }

  project.title = title || project.title;
  project.description = description !== undefined ? description : project.description;
  project.dueDate = dueDate || project.dueDate;
  project.status = status || project.status;
  project.progress = progress !== undefined ? progress : project.progress;

  if (members) {
    const memberList = members;
    if (!memberList.includes(project.createdBy.toString())) {
      memberList.push(project.createdBy);
    }
    project.members = memberList;
  }

  const updatedProject = await project.save();

  await ActivityLog.create({
    text: `updated the project "${project.title}"`,
    user: req.user._id,
    project: project._id,
  });

  const populatedProject = await Project.findById(updatedProject._id)
    .populate('createdBy', 'name email role')
    .populate('members', 'name email role');

  res.status(200).json(populatedProject);
});

export const deleteProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    res.status(404);
    return next(new Error('Project not found'));
  }

  const projectTasks = await Task.find({ project: project._id });
  const taskIds = projectTasks.map((t) => t._id);

  await Comment.deleteMany({ task: { $in: taskIds } });
  await Task.deleteMany({ project: project._id });
  await Project.deleteOne({ _id: project._id });

  res.status(200).json({ message: 'Project and all associated tasks deleted' });
});

export const addProjectMember = asyncHandler(async (req, res, next) => {
  const { userId } = req.body;

  if (!userId) {
    res.status(400);
    return next(new Error('User ID is required'));
  }

  const project = await Project.findById(req.params.id);
  if (!project) {
    res.status(404);
    return next(new Error('Project not found'));
  }

  const userExists = await User.findById(userId);
  if (!userExists) {
    res.status(404);
    return next(new Error('User to add not found'));
  }

  if (project.members.includes(userId)) {
    res.status(400);
    return next(new Error('User is already a member of this project'));
  }

  project.members.push(userId);
  await project.save();

  await ActivityLog.create({
    text: `added "${userExists.name}" to project "${project.title}"`,
    user: req.user._id,
    project: project._id,
  });

  const populatedProject = await Project.findById(project._id)
    .populate('createdBy', 'name email role')
    .populate('members', 'name email role');

  res.status(200).json(populatedProject);
});
