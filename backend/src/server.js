import express from 'express';
import 'dotenv/config';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import mongoose from 'mongoose';
import resumeRoutes from './routes/resume.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import reportRoutes from './routes/report.routes.js';
import emailRoutes from './routes/email.routes.js';
import transcriptionRoutes from './routes/transcription.routes.js';
import ttsRoutes from './routes/tts.routes.js';
import atsRoutes from './routes/ats.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

await connectDB();

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(helmet());
app.use(
  cors({
    origin: function (origin, callback) {
      const allowed = [
        process.env.FRONTEND_URL,
        'http://localhost:5173',
        'http://localhost:3000',
      ].filter(Boolean);

      if (!origin) return callback(null, true);
      if (allowed.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  }),
);
app.use(morgan(':method :status :response-time ms'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', (req, res, next) => {
  const ids = [req.body?.sessionId, req.body?.resumeId];
  if (
    ids.some(
      (x) => x !== undefined && (typeof x !== 'string' || !mongoose.isObjectIdOrHexString(x)),
    )
  )
    return res.status(400).json({ message: 'Invalid identifier' });
  next();
});
app.use('/api/resume', resumeRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/report', reportRoutes);
app.use('/api/email', emailRoutes);
app.use('/api', transcriptionRoutes);
app.use('/api', ttsRoutes);
app.use('/api/ats', atsRoutes);

app.get('/api/health', async (req, res) => {
  let mongoStatus = 'disconnected';
  let aiStatus = 'unreachable';

  try {
    await mongoose.connection.db.admin().ping();
    mongoStatus = 'connected';
  } catch (e) {}

  try {
    const response = await fetch(
      (process.env.PYTHON_AI_SERVICE_URL || 'http://localhost:8000') + '/health',
      { signal: AbortSignal.timeout(3000) },
    );
    if (response.ok) aiStatus = 'reachable';
  } catch (e) {}

  res.json({
    status: 'ok',
    service: 'nexus-backend',
    version: '2.1.0',
    timestamp: new Date().toISOString(),
    mongo: mongoStatus,
    aiService: aiStatus,
  });
});

app.get('/health', (req, res) => res.redirect('/api/health'));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const invalid =
    err.name === 'CastError' ||
    err.name === 'MulterError' ||
    err.status === 400 ||
    /Only PDF|Invalid file/.test(err.message);
  res
    .status(invalid ? 400 : 500)
    .json({ message: invalid ? 'Check file type, size and form fields.' : 'Request failed.' });
});

app.listen(PORT, process.env.HOST, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
});
