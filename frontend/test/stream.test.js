import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readTurn } from '../src/services/api.js';
function chunks(events) {
  const bytes = new TextEncoder().encode(events.map((e) => JSON.stringify(e) + '\n').join(''));
  return new ReadableStream({
    start(c) {
      for (const b of bytes) c.enqueue(Uint8Array.of(b));
      c.close();
    },
  });
}
test('fragmented UTF-8 tokens display in order before commit', async () => {
  const frames = [];
  const final = { question: 'Résumé?', shouldEnd: false };
  assert.deepEqual(
    await readTurn(chunks([{ delta: 'Ré' }, { delta: 'sumé?' }, final]), (v) => frames.push(v)),
    final,
  );
  assert.deepEqual(frames, ['Ré', 'Résumé?']);
});
test('interrupted responses never count as saved answers', async () => {
  await assert.rejects(
    readTurn(chunks([{ delta: 'partial' }, { error: true }]), () => {}),
    /interrupted/,
  );
});
