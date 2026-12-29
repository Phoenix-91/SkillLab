import test from 'node:test';
import assert from 'node:assert/strict';
import { uploadResume } from '../src/controllers/resume.controller.js';
import { aiService } from '../src/services/aiService.js';
import Resume from '../src/models/Resume.model.js';

test('only filename, owner and analyzed fields are saved', async (t) => {
  const structuredData = { skills: ['React'] };
  const body = { filename: 'sample.pdf', text: 'Built a React app.', filepath: '/unused' };
  const parse = t.mock.method(aiService, 'parseResume', async () => structuredData);
  const save = t.mock.method(Resume, 'create', async () => ({ _id: 'saved' }));
  const res = { status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
  await uploadResume({ userId: 'owner', body }, res);
  assert.equal(res.code, 201);
  assert.deepEqual(res.data, { resumeId: 'saved' });
  assert.deepEqual(parse.mock.calls[0].arguments, [body.text]);
  assert.deepEqual(save.mock.calls[0].arguments, [
    { userId: 'owner', filename: body.filename, structuredData },
  ]);
  for (const text of ['', '   ', 'a'.repeat(24001), null]) {
    await uploadResume({ body: { ...body, text } }, res);
    assert.equal(res.code, 400);
  }
  assert.equal(parse.mock.callCount(), 1);
  assert.equal(save.mock.callCount(), 1);
});
