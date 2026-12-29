import { requireDB } from '../config/db.js';
import Resume from '../models/Resume.model.js';
import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import { uploadResume, getResume } from '../controllers/resume.controller.js';

const router = express.Router();

router.get('/', requireAuth, requireDB, async (req, res, next) => {
  try {
    res.json(
      await Resume.find({ userId: req.userId })
        .select('filename createdAt structuredData.skills')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
    );
  } catch (e) {
    next(e);
  }
});
router.post('/upload', requireAuth, requireDB, upload.single('resume'), uploadResume);
router.get('/:id', requireAuth, requireDB, getResume);

export default router;
