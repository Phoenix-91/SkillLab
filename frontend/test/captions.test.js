import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openCaptions } from '../src/services/captions.js';

test('interim captions replace partial words without duplicating final segments', async (t) => {
  const oldLocation = globalThis.location,
    oldSocket = globalThis.WebSocket;
  let socket;
  globalThis.location = { href: 'http://localhost/' };
  globalThis.WebSocket = class {
    static OPEN = 1;
    readyState = 1;
    sent = [];
    constructor() {
      socket = this;
    }
    send(data) {
      this.sent.push(data);
    }
    close() {
      this.closed = true;
    }
    receive(event) {
      this.onmessage({ data: JSON.stringify(event) });
    }
  };
  t.after(() => {
    globalThis.location = oldLocation;
    globalThis.WebSocket = oldSocket;
  });
  const updates = [];
  const live = openCaptions(
    'test',
    async () => 'session',
    (value) => updates.push(value),
  );
  await Promise.resolve();
  socket.onopen();
  live.push('chunk');
  assert.equal(socket.sent.length, 1);
  socket.receive({ ready: true });
  assert.equal(socket.sent[1], 'chunk');
  socket.receive({ text: 'We te' });
  socket.receive({ text: 'We tested', final: true });
  socket.receive({ text: 'the form' });
  const result = live.finish();
  assert.equal(socket.sent.at(-1), 'finish');
  socket.receive({ text: 'the form.', final: true });
  socket.receive({ done: true });
  assert.equal(await result, 'We tested the form.');
  assert.deepEqual(updates, ['We te', 'We tested', 'We tested the form', 'We tested the form.']);
  assert.equal(socket.closed, true);
  const cancelled = openCaptions(
    'test',
    async () => 'session',
    () => assert.fail(),
  );
  cancelled.close();
  assert.equal(await cancelled.finish(), '');
});
