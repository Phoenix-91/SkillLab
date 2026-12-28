import Report from '../models/Report.model.js';
import Session from '../models/InterviewSession.model.js';
import Resume from '../models/Resume.model.js';
import { aiService } from '../services/aiService.js';

const pending = new Map();
async function load(sessionId, userId) {
  const session = await Session.findOne({ _id: sessionId, userId }).lean();
  if (!session) return null;
  // Check ownership before reuse
  const existing = await Report.findOne({ sessionId }).lean();
  if (existing) return existing;
  const answered = session.qaHistory.filter((q) => q.answer?.trim());
  if (session.status !== 'completed' || !answered.length) return null;
  const resume = await Resume.findOne({ _id: session.resumeId, userId }).lean();
  if (!resume) return null;
  const data = await aiService.generateReport(
    session.aiSessionId,
    answered,
    resume.structuredData,
    session.jobRole,
    session.experienceLevel,
  );
  const report = new Report({ ...data, sessionId });
  await report.validate();
  return Report.findOneAndUpdate(
    { sessionId },
    { $setOnInsert: report.toObject() },
    { returnDocument: 'after', upsert: true },
  ).lean();
}
export async function getReport(req, res) {
  const { sessionId } = req.params,
    key = req.userId + ':' + sessionId;
  try {
    if (!pending.has(key))
      pending.set(
        key,
        load(sessionId, req.userId).finally(() => pending.delete(key)),
      );
    const result = await pending.get(key);
    if (!result)
      return res.status(404).json({ message: 'No completed interview with answers found.' });
    res.json(result);
  } catch {
    res.status(502).json({ message: 'Feedback unavailable. Your answers are saved. Try again.' });
  }
}
