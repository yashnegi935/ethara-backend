import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';

export const updateAvatar = asyncHandler(async (req, res, next) => {
  const { avatar } = req.body;

  if (!avatar) {
    res.status(400);
    return next(new Error('Avatar URL is required'));
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    res.status(404);
    return next(new Error('User not found'));
  }

  user.avatar = avatar;
  await user.save();

  res.status(200).json({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
  });
});

export const getUserActivity = asyncHandler(async (req, res) => {
  const logs = await ActivityLog.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20);

  res.status(200).json(logs);
});
