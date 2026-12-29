import test from 'node:test';
import assert from 'node:assert/strict';
import { Server } from 'node:http';
import mongoose from 'mongoose';
import connectDB, { requireDB } from '../src/config/db.js';

test('missing MongoDB configuration leaves health and auth available', async (t) => {
  process.env.MONGODB_URI = '';
  process.env.PORT = '0';
  process.env.HOST = '127.0.0.1';
  process.env.PYTHON_AI_SERVICE_URL = 'http://127.0.0.1:1';
  const { default: entrypoint, server } = await import('../src/server.js');
  t.after(() => server.close());
  assert.ok(entrypoint instanceof Server, 'Vercel needs a default HTTP server export');
  assert.equal(entrypoint, server);
  if (!server.listening) await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  const health = await fetch(url + '/api/health');
  assert.equal(health.status, 503);
  assert.equal((await health.json()).mongo, 'disconnected');
  assert.equal((await fetch(url + '/api/interviews/history?summary=1')).status, 401);
});

test('database requests share a connection attempt and retry after failure', async (t) => {
  process.env.MONGODB_URI = 'mongodb://localhost/test';
  const connect = t.mock.method(mongoose, 'connect', async () => {});
  connect.mock.mockImplementationOnce(async () => { throw new Error('offline'); });
  const res = { status(code) { this.code = code; return this; }, json() {} };
  await Promise.all([requireDB({}, res, assert.fail), assert.rejects(connectDB(), /offline/)]);
  assert.equal(res.code, 503);
  assert.equal(connect.mock.callCount(), 1);
  await connectDB();
  assert.equal(connect.mock.callCount(), 2);
});
