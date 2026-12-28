import fs from 'fs';
import Resume from '../models/Resume.model.js';
import { aiService } from '../services/aiService.js';

export const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const structuredData = await aiService.parseResume(req.file.path);
    const resume = await Resume.create({
      userId: req.userId,
      filename: req.file.originalname,
      filepath: req.file.path,
      structuredData,
    });
    res.status(201).json({ resumeId: resume._id, structuredData });
  } catch {
    res.status(502).json({ message: 'Could not read your résumé. Check the PDF and try again.' });
  } finally {
    if (req.file) await fs.promises.unlink(req.file.path).catch(() => {});
  }
};
export const getResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    res.json(resume);
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve resume' });
  }
};
