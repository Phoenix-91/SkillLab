import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import { analyzeResume, getReport, downloadReport } from '../controllers/ats.controller.js';
const router = express.Router();
router.use(requireAuth);
router.post('/analyze', upload.single('resume'), analyzeResume);
router.get('/report/:reportId', getReport);
router.get('/download/:reportId', downloadReport);

export default router;
