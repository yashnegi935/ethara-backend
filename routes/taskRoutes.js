import express from 'express';
import {
  updateTask,
  deleteTask,
} from '../controllers/taskController.js';
import { getTaskComments, createTaskComment } from '../controllers/commentController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router
  .route('/:id')
  .put(protect, updateTask)
  .delete(protect, adminOnly, deleteTask);

router
  .route('/:taskId/comments')
  .get(protect, getTaskComments)
  .post(protect, createTaskComment);

export default router;
