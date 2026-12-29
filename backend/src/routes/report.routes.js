import { requireDB } from '../config/db.js';
import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { getReport } from '../controllers/report.controller.js';

const router = express.Router();

router.get('/:sessionId', requireAuth, requireDB, getReport);

export default router;
