import express from 'express';
import { speakText } from '../controllers/tts.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/speak', requireAuth, speakText);

export default router;
