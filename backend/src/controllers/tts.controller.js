import { textToSpeech } from '../services/deepgramService.js';

export const speakText = async (req, res) => {
  try {
    const { text } = req.body;

    if (typeof text !== 'string' || text.length > 2000 || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No text provided for speech synthesis',
      });
    }

    const audioBuffer = await textToSpeech(text);

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': audioBuffer.length,
      'Cache-Control': 'private, no-store',
    });

    res.send(audioBuffer);
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to generate speech. Please try again.',
    });
  }
};

export default {
  speakText,
};
