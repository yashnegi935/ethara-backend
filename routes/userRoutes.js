import express from 'express';
import { getUsers } from '../controllers/authController.js';
import { updateAvatar, getUserActivity } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getUsers);
router.put('/profile/avatar', protect, updateAvatar);
router.get('/profile/activity', protect, getUserActivity);

export default router;
