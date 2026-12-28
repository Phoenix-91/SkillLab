import { createClient } from '@deepgram/sdk';

let deepgramClient = null;

const getDeepgramClient = () => {
  if (!deepgramClient) {
    const apiKey = process.env.DEEPGRAM_API_KEY;

    if (!apiKey) {
      throw new Error('DEEPGRAM_API_KEY is not configured in environment variables');
    }

    deepgramClient = createClient(apiKey, {
      global: {
        fetch: {
          options: {
            timeout: 30000,
          },
        },
      },
    });
  }

  return deepgramClient;
};

export const transcribeAudio = async (audioBuffer, mimeType = 'audio/webm') => {
  try {
    const deepgram = getDeepgramClient();

    const options = {
      model: 'nova-2',
      language: 'en',
      smart_format: true,
      punctuate: true,
      diarize: false,
      utterances: false,
    };

    const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
      audioBuffer,
      options,
    );

    if (error) {
      throw new Error(`Deepgram API error: ${error.message}`);
    }

    const channel = result.results?.channels?.[0];
    const alternative = channel?.alternatives?.[0];

    if (!alternative || !alternative.transcript) {
      throw new Error(
        'No transcript found in Deepgram response. Audio may be silent or too short.',
      );
    }

    const transcript = alternative.transcript;
    const confidence = alternative.confidence || 0;
    const duration = result.metadata?.duration || 0;

    return {
      success: true,
      transcript: transcript.trim(),
      confidence: parseFloat(confidence.toFixed(4)),
      duration: parseFloat(duration.toFixed(2)),
      words: alternative.words?.length || 0,
    };
  } catch (error) {
    throw new Error(`Failed to transcribe audio: ${error.message}`);
  }
};

export const textToSpeech = async (text) => {
  try {
    const deepgram = getDeepgramClient();

    if (typeof text !== 'string' || text.length > 2000 || text.trim().length === 0) {
      throw new Error('No text provided for speech synthesis');
    }

    const response = await deepgram.speak.request(
      { text: text },
      {
        model: 'aura-stella-en',
      },
    );

    const stream = await response.getStream();

    if (!stream) {
      throw new Error('Failed to get audio stream from Deepgram');
    }

    const chunks = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    const audioBuffer = Buffer.concat(chunks);

    return audioBuffer;
  } catch (error) {
    throw new Error(`Failed to generate speech: ${error.message}`);
  }
};

export const validateAudioFile = (file) => {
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

  const maxSize = 25 * 1024 * 1024;

  if (!file) {
    return { valid: false, error: 'No audio file provided' };
  }

  if (!allowedMimeTypes.includes(file.mimetype)) {
    return {
      valid: false,
      error: `Unsupported audio format: ${file.mimetype}. Supported formats: webm, wav, mp3, ogg`,
    };
  }

  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB. Maximum size: 25MB`,
    };
  }

  return { valid: true };
};

export default {
  transcribeAudio,
  textToSpeech,
  validateAudioFile,
};
