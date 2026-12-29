import express from 'express';
import multer from 'multer';
import { transcribeAudioFile } from '../controllers/transcription.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

const upload = multer({
  storage: multer.diskStorage({}),
  limits: {
    fileSize: 25 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      'audio/webm',
      'audio/mp4',
      'audio/wav',
      'audio/wave',
      'audio/x-wav',
      'audio/mpeg',
      'audio/mp3',
      'audio/ogg',
      'audio/opus',
    ];

    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}. Only audio files are allowed.`));
    }
  },
});

router.post('/transcribe-audio', requireAuth, upload.single('audio'), transcribeAudioFile);

export default router;
