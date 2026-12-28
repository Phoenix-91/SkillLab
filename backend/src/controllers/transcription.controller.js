import fs from 'node:fs/promises';
import { transcribeAudio, validateAudioFile } from '../services/deepgramService.js';
export async function transcribeAudioFile(req, res) {
  if (!req.file) return res.status(400).json({ success: false, error: 'No audio uploaded.' });
  try {
    const validation = validateAudioFile(req.file);
    if (!validation.valid) return res.status(400).json({ success: false, error: validation.error });
    const buffer = await fs.readFile(req.file.path);
    res.json(await transcribeAudio(buffer, req.file.mimetype));
  } catch {
    res.status(502).json({ success: false, error: 'Could not transcribe audio.' });
  } finally {
    await fs.unlink(req.file.path).catch(() => {});
  }
}
