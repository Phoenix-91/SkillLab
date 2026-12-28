import { reportStatus } from './report.controller.js';
import Session from '../models/InterviewSession.model.js';
import Resume from '../models/Resume.model.js';
import Report from '../models/Report.model.js';
import { aiService } from '../services/aiService.js';

const owned = (req, id) => ({ _id: id, userId: req.userId });
const missing = (res) => res.status(404).json({ message: 'Session not found' });
const conflict = (res) =>
  res.status(409).json({ message: 'This interview changed. Reload to continue.' });
const valid = (s, n) => typeof s === 'string' && s.trim() && s.length <= n;
export async function startInterview(req, res) {
  try {
    const { resumeId, jobRole, experienceLevel } = req.body;
    if (!resumeId || !valid(jobRole, 120) || !valid(experienceLevel, 60))
      return res.status(400).json({ message: 'Choose a résumé, role and level.' });
    const resume = await Resume.findOne(owned(req, resumeId)).lean();
    if (!resume) return res.status(404).json({ message: 'Résumé not found' });
    const { sessionId: aiSessionId, question } = await aiService.startInterview(
      resume.structuredData,
      jobRole,
      experienceLevel,
    );
    if (!valid(question, 4000)) throw Error();
    const session = await Session.create({
      userId: req.userId,
      resumeId,
      jobRole,
      experienceLevel,
      aiSessionId,
      qaHistory: [{ questionNumber: 1, question, answer: '', timestamp: new Date() }],
    });
    res.status(201).json({ sessionId: session.id, question });
  } catch {
    res
      .status(502)
      .json({ message: 'Could not start the interview. Check the AI service and retry.' });
  }
}
export async function getSession(req, res, next) {
  try {
    const session = await Session.findOne(owned(req, req.params.id)).select('-aiSessionId').lean();
    return session ? res.json(session) : missing(res);
  } catch (e) {
    next(e);
  }
}
const pending = new Set();
export async function sendMessage(req, res) {
  const { sessionId, userAnswer, questionNumber } = req.body;
  if (!valid(userAnswer, 6000) || !sessionId)
    return res.status(400).json({ message: 'Enter an answer of up to 6,000 characters.' });
  const key = req.userId + ':' + sessionId;
  if (pending.has(key)) return conflict(res);
  pending.add(key);
  const abort = new AbortController();
  res.on('close', () => abort.abort());
  const emit = (data) => res.write(JSON.stringify(data) + '\n');
  try {
    const session = await Session.findOne(owned(req, sessionId));
    if (!session) return missing(res);
    const count = session.qaHistory.length;
    if (session.status !== 'active' || (questionNumber !== undefined && questionNumber !== count))
      return conflict(res);
    const shouldEnd = count >= 15;
    let question = 'Thank you for your time. That concludes our interview.';
    session.qaHistory.at(-1).answer = userAnswer.trim();
    const answeredAt = new Date();
    session.qaHistory.at(-1).answeredAt = answeredAt;
    if (!shouldEnd) {
      const resume = await Resume.findOne(owned(req, session.resumeId))
        .select('structuredData')
        .lean();
      if (!resume) return missing(res);
      const stream = req.get('accept') === 'application/x-ndjson';
      if (stream) res.set({ 'Content-Type': 'application/x-ndjson', 'X-Accel-Buffering': 'no' });
      question = await aiService.turn(
        {
          resumeData: resume.structuredData,
          jobRole: session.jobRole,
          experienceLevel: session.experienceLevel,
          qaHistory: session.qaHistory.map(({ question, answer }) => ({ question, answer })),
        },
        abort.signal,
        stream ? (delta) => emit({ delta }) : null,
      );
      if (!valid(question, 4000)) throw Error();
      session.qaHistory.push({
        questionNumber: count + 1,
        question,
        answer: '',
        timestamp: new Date(),
      });
    } else {
      session.status = 'completed';
      session.endedAt = new Date();
    }
    if (abort.signal.aborted) return;
    // Commit before confirming delivery
    await session.save();
    if (res.headersSent) {
      emit({ question, shouldEnd, answeredAt, timestamp: session.qaHistory.at(-1).timestamp });
      res.end();
    } else
      res.json({ question, shouldEnd, answeredAt, timestamp: session.qaHistory.at(-1).timestamp });
  } catch (e) {
    if (res.destroyed) return;
    if (res.headersSent) {
      emit({ error: true });
      return res.end();
    }
    if (e.name === 'VersionError') return conflict(res);
    res
      .status(502)
      .json({ message: 'Could not save your answer. Retry or reload to check progress.' });
  } finally {
    pending.delete(key);
  }
}
export async function endInterview(req, res, next) {
  try {
    if (!req.body.sessionId) return missing(res);
    const filter = owned(req, req.body.sessionId);
    const session = await Session.findOne(filter);
    if (!session) return missing(res);
    if (session.status !== 'completed') {
      const { userAnswer, questionNumber } = req.body;
      if (
        userAnswer &&
        questionNumber === session.qaHistory.length &&
        !session.qaHistory.at(-1)?.answer
      ) {
        if (!valid(userAnswer, 6000))
          return res.status(400).json({ message: 'Invalid final answer.' });
        session.qaHistory.at(-1).answer = userAnswer.trim();
        session.qaHistory.at(-1).answeredAt = new Date();
      }
      session.status = 'completed';
      session.endedAt = new Date();
      await session.save();
    }
    res.json({
      message: 'Interview ended successfully',
      answered: session.qaHistory.some((q) => q.answer?.trim()),
    });
  } catch (e) {
    if (e.name === 'VersionError') return conflict(res);
    next(e);
  }
}
export async function getHistory(req, res, next) {
  try {
    if (req.query.summary !== '1')
      return res.json(
        await Session.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(10).lean(),
      );
    const rows = await Session.aggregate([
      { $match: { userId: req.userId } },
      { $sort: { createdAt: -1 } },
      { $limit: 10 },
      {
        $project: {
          createdAt: 1,
          startedAt: 1,
          status: 1,
          experienceLevel: 1,
          jobRole: 1,
          endedAt: 1,
          answeredCount: {
            $size: {
              $filter: {
                input: { $ifNull: ['$qaHistory', []] },
                as: 'turn',
                cond: { $ne: [{ $trim: { input: { $ifNull: ['$$turn.answer', ''] } } }, ''] },
              },
            },
          },
        },
      },
      {
        $lookup: {
          from: Report.collection.name,
          localField: '_id',
          foreignField: 'sessionId',
          pipeline: [{ $project: { overallScore: 1, categoryScores: 1 } }],
          as: 'report',
        },
      },
      { $set: { report: { $first: '$report' } } },
    ]);
    res.json(rows.map((row) => ({ ...row, reportStatus: reportStatus(req.userId, row) })));
  } catch (e) {
    next(e);
  }
}
