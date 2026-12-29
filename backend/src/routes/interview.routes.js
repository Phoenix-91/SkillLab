import { requireDB } from '../config/db.js';
import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  startInterview,
  sendMessage,
  endInterview,
  getSession,
  getHistory,
} from '../controllers/interview.controller.js';

const router = express.Router();

router.post('/start', requireAuth, requireDB, startInterview);
router.post('/message', requireAuth, requireDB, sendMessage);
router.post('/end', requireAuth, requireDB, endInterview);
router.get('/history', requireAuth, requireDB, getHistory);

router.get('/:id', requireAuth, requireDB, getSession);
export default router;
