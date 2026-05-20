import express from 'express';
import {
  getProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
} from '../controllers/projectController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { getProjectTasks, createProjectTask } from '../controllers/taskController.js';

const router = express.Router();

router
  .route('/')
  .get(protect, getProjects)
  .post(protect, adminOnly, createProject);

router
  .route('/:id')
  .get(protect, getProjectById)
  .put(protect, adminOnly, updateProject)
  .delete(protect, adminOnly, deleteProject);

router.post('/:id/members', protect, adminOnly, addProjectMember);

// Nested task routes
router
  .route('/:id/tasks')
  .get(protect, getProjectTasks)
  .post(protect, adminOnly, createProjectTask);

export default router;
