import 'dotenv/config';
import axios from 'axios';
import fs from 'node:fs';
import FormData from 'form-data';
import { StringDecoder } from 'node:string_decoder';
const client = axios.create({
  baseURL: (process.env.PYTHON_AI_SERVICE_URL || 'http://127.0.0.1:8000') + '/ai',
  timeout: 90000,
  headers: process.env.AI_SERVICE_TOKEN ? { 'x-service-token': process.env.AI_SERVICE_TOKEN } : {},
});
const post = async (path, data) => (await client.post(path, data)).data;
export const aiService = {
  parseResume(path) {
    const form = new FormData();
    form.append('file', fs.createReadStream(path), {
      filename: 'resume.pdf',
      contentType: 'application/pdf',
    });
    return post('/parse-resume', form);
  },
  startInterview: (resumeData, jobRole, experienceLevel) =>
    post('/interview/start', { resumeData, jobRole, experienceLevel, stateless: true }),
  async turn(data, signal, emit) {
    const response = await client.post(
      '/interview/turn',
      { ...data, sessionId: 'stateless' },
      { signal, responseType: 'stream' },
    );
    let result = '';
    // Preserve split UTF-8 characters
    const decoder = new StringDecoder('utf8');
    for await (const chunk of response.data) {
      const text = decoder.write(chunk);
      result += text;
      if (text) emit?.(text);
    }
    return (result + decoder.end()).trim();
  },
  generateReport: (sessionId, qaHistory, resumeData, jobRole, experienceLevel) =>
    post('/report/generate', { sessionId, qaHistory, resumeData, jobRole, experienceLevel }),
};
