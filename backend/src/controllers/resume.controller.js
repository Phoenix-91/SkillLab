import Resume from '../models/Resume.model.js';
import { aiService } from '../services/aiService.js';

export const uploadResume = async (req, res) => {
  const { text, filename } = req.body || {};
  if (typeof text !== 'string' || !text.trim() || text.length > 24000 ||
      typeof filename !== 'string' || !filename.trim() || filename.length > 255) {
    return res.status(400).json({ message: 'Choose a PDF with readable text.' });
  }
  let structuredData;
  try {
    structuredData = await aiService.parseResume(text);
  } catch (error) {
    console.error('Résumé analysis failed', error.response?.status ?? error.code);
    return res.status(502).json({ message: 'Résumé analysis is unavailable. Please retry shortly.' });
  }
  try {
    const resume = await Resume.create({
      userId: req.userId,
      filename,
      structuredData,
    });
    res.status(201).json({ resumeId: resume._id });
  } catch {
    res.status(503).json({ message: 'Could not save résumé details. Please retry.' });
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
