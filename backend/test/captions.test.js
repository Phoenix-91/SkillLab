import { test } from 'node:test';
import { once } from 'node:events';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { attachCaptions } from '../src/services/liveCaptions.js';

test('unauthenticated audio never starts captions', { timeout: 5000 }, async (t) => {
  const server = createServer();
  attachCaptions(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  for (const message of [Buffer.from('audio'), '{', '{}']) {
    const client = new WebSocket(
      'ws://127.0.0.1:' + server.address().port + '/api/interviews/captions',
    );
    await once(client, 'open');
    let delivered = false;
    client.on('message', () => {
      delivered = true;
    });
    client.send(message);
    await once(client, 'close');
    assert.equal(delivered, false);
  }
});
