import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { EventEmitter } from 'node:events';
import {
  getHistory,
  getSession,
  startInterview,
  sendMessage,
  endInterview,
} from '../src/controllers/interview.controller.js';
import { getReport } from '../src/controllers/report.controller.js';
import { getReport as getATS, downloadReport } from '../src/controllers/ats.controller.js';
import { requireAuth } from '../src/middleware/auth.middleware.js';
import { aiService } from '../src/services/aiService.js';
import Resume from '../src/models/Resume.model.js';
import ATS from '../src/models/atsReport.model.js';
import Session from '../src/models/InterviewSession.model.js';
import Report from '../src/models/Report.model.js';
import { randomUUID } from 'node:crypto';

const owner = randomUUID();
function response() {
  return Object.assign(new EventEmitter(), {
    code: 200,
    status(code) {
      this.code = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
    set() {},
    write(s) {
      this.headersSent = true;
      this.text = (this.text || '') + s;
    },
    end() {},
  });
}
async function call(fn, body = {}, userId = owner, params = {}) {
  const res = response();
  await fn(
    {
      userId,
      params,
      body,
      query: { summary: '1' },
      get: () => (body.stream ? 'application/x-ndjson' : undefined),
    },
    res,
    (e) => {
      throw e;
    },
  );
  return res;
}
test('no implicit development identity', async () => {
  const res = response();
  await requireAuth({ get: () => undefined }, res, () => assert.fail('anonymous request accepted'));
  assert.equal(res.code, 401);
});
test('reject blank answers before a query', async () => {
  assert.equal((await call(sendMessage, { sessionId: '1', userAnswer: '  ' })).code, 400);
});
test(
  'session ownership, persistence, turn count, feedback caching and recovery',
  { skip: !process.env.NEXUS_TEST_DB },
  async (t) => {
    await mongoose.connect('mongodb://127.0.0.1:27017/nexus_test', {
      serverSelectionTimeoutMS: 4000,
    });
    const ids = [];
    t.after(async () => {
      await Promise.all([
        Session.deleteMany({ userId: owner }),
        Resume.deleteMany({ userId: owner }),
        ATS.deleteMany({ userId: owner }),
        Report.deleteMany({ sessionId: { $in: ids } }),
      ]);
      await mongoose.disconnect();
    });
    const live = process.env.NEXUS_LIVE_TEST === '1';
    if (!live) {
      t.mock.method(aiService, 'startInterview', async () => ({
        sessionId: randomUUID(),
        question: 'Introduce your project.',
      }));
      t.mock.method(aiService, 'turn', async () => 'Which trade-off did you make?');
      t.mock.method(aiService, 'generateReport', async () => ({ overallScore: 75 }));
    }
    const resume = await Resume.create({
      userId: owner,
      filename: 'test.pdf',
      filepath: 'test',
      structuredData: { skills: ['React'] },
    });
    const ats = await ATS.create({ userId: owner, jobRole: 'Frontend Developer', atsScore: 72 });
    for (const fn of [getATS, downloadReport])
      assert.equal((await call(fn, {}, 'other', { reportId: ats.id })).code, 404);
    const data = { resumeId: resume.id, jobRole: 'Frontend Developer', experienceLevel: 'junior' };
    assert.equal((await call(startInterview, data, 'other')).code, 404);
    const started = await call(startInterview, data);
    assert.equal(started.code, 201);
    const sessionId = started.body.sessionId;
    ids.push(sessionId);
    assert.equal((await call(getSession, {}, 'other', { id: sessionId })).code, 404);
    const payload = {
      sessionId,
      userAnswer:
        'I built a study planner in React. I measured re-renders in Profiler and memoized the list after comparing the cost of rendering and caching.',
    };
    const count = live ? 2 : 15;
    for (let i = 1; i <= count; i++) {
      const result = await call(sendMessage, {
        ...payload,
        questionNumber: i,
        stream: live && i === 1,
      });
      assert.equal(result.code, 200);
      if (live && i === 1) {
        const events = result.text
          .trim()
          .split('\n')
          .map((line) => JSON.parse(line));
        assert.equal(
          events.at(-1).question,
          events
            .slice(0, -1)
            .map((e) => e.delta)
            .join('')
            .trim(),
        );
      } else assert.equal(result.body.shouldEnd, i === 15);
      assert.equal((await call(sendMessage, { ...payload, questionNumber: i })).code, 409);
    }
    const stored = (await call(getSession, {}, owner, { id: sessionId })).body;
    assert.equal(stored.qaHistory.filter((q) => q.answer).length, count);
    await call(endInterview, { sessionId });
    const [first, second] = await Promise.all(
      [1, 2].map(() => call(getReport, {}, owner, { sessionId })),
    );
    assert.equal(first.code, 200);
    assert.equal(String(first.body._id), String(second.body._id));
    assert.equal((await call(getReport, {}, 'other', { sessionId })).code, 404);
    const times = [];
    for (let i = 0; i <= 20; i++) {
      const start = performance.now();
      const [history] = (await call(getHistory)).body;
      if (i) times.push(performance.now() - start);
      assert.equal(history.report.overallScore, first.body.overallScore);
      assert.ok(!history.qaHistory);
    }
    t.diagnostic('history controller median ms ' + times.sort((a, b) => a - b)[9]);
  },
);
