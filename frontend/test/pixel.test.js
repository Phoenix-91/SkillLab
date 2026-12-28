import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { assets, badges, historyAction, nextTab, novaState, previews } from '../src/utils/pixel.js';

test('registry covers every GIF with its exact case and intrinsic size', () => {
  const root = new URL('../public/', import.meta.url);
  const files = readdirSync(root, { recursive: true })
    .filter((s) => /\.gif$/i.test(s))
    .map((s) => '/' + s.replaceAll('\\', '/'));
  assert.deepEqual(
    Object.values(assets)
      .map((a) => a.src)
      .sort(),
    files.sort(),
  );
  for (const { src, width, height } of Object.values(assets)) {
    const data = readFileSync(new URL(src.slice(1), root));
    assert.equal(data.toString('ascii', 0, 3), 'GIF');
    assert.deepEqual([data.readUInt16LE(6), data.readUInt16LE(8)], [width, height], src);
  }
  for (const file of [
    '../index.html',
    '../public/nex2/cursors.css',
    '../src/index.css',
    '../src/pages/room.css',
  ])
    assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), 'utf8'), /\.png/i);
});

test('history keeps active sessions separate from absent, failed and saved reports', () => {
  const session = { _id: 'abc', status: 'completed', answeredCount: 0 };
  assert.equal(historyAction({ ...session, status: 'active' }).to, '/interview/abc');
  assert.equal(historyAction(session).state.empty, true);
  assert.equal(historyAction({ ...session, report: { overallScore: 0 } }).state.empty, false);
  assert.equal(
    historyAction({ ...session, answeredCount: 1, reportStatus: 'failed' }).label,
    'Retry feedback',
  );
  assert.equal(
    historyAction({ ...session, answeredCount: 1, reportStatus: 'pending' }).to,
    '/report/abc',
  );
});

test('badges retain distinct vector icons and original milestones without image files', () => {
  const icons = readFileSync(new URL('../src/components/PixelIcon.jsx', import.meta.url), 'utf8');
  const completed = { status: 'completed' };
  assert.deepEqual(
    badges([]).map(([name]) => name),
    ['flag', 'medal', 'trophy'],
  );
  for (const [name, , earned] of badges([])) {
    assert.match(icons, new RegExp(name + '\\s*:\\s*[\'"]M'));
    assert.equal(earned, false);
  }
  assert.deepEqual(
    badges([completed, { status: 'active' }]).map((b) => b[2]),
    [true, true, false],
  );
  assert.ok(badges(Array(3).fill(completed)).every((b) => b[2]));
});

test('preview steps follow keyboard order and wrap', () => {
  assert.deepEqual(previews, ['Set your role', 'Practice aloud', 'Review feedback']);
  for (const [i, key, result] of [
    [0, 'ArrowLeft', 2],
    [2, 'ArrowRight', 0],
    [1, 'Home', 0],
    [0, 'End', 2],
    [1, 'Tab', 1],
  ])
    assert.equal(nextTab(i, key, previews.length), result);
});

test('Nova follows playback, microphone activity and interruption', () => {
  for (const [state, speaking, expected] of [
    ['idle', false, 'idle'],
    ['recording', false, 'idle'],
    ['recording', true, 'listening'],
    ['transcribing', false, 'thinking'],
    ['loading', false, 'thinking'],
    ['playing', false, 'speaking'],
    ['idle', true, 'idle'],
  ])
    assert.equal(novaState({ state, speaking }), expected);
  assert.equal(novaState({ state: 'idle' }, '', true), 'wave');
  assert.equal(novaState({ state: 'playing' }, 'Thinking'), 'thinking');
});
