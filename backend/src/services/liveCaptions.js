import WebSocket, { WebSocketServer } from 'ws';
import { sessionUser } from '../middleware/auth.middleware.js';
import Session from '../models/InterviewSession.model.js';
import connectDB from '../config/db.js';

async function authorize({ token, id }) {
  const userId = await sessionUser(token);
  if (!userId || typeof id !== 'string') return null;
  await connectDB();
  if (!(await Session.exists({ _id: id, userId, status: 'active' }))) return null;
  return userId;
}

const endpoint =
  'wss://api.deepgram.com/v1/listen?model=nova-2&language=en&smart_format=true&interim_results=true&punctuate=true';
export function attachCaptions(server, authenticate = authorize) {
  const sockets = new WebSocketServer({
    server,
    path: '/api/interviews/captions',
    maxPayload: 512 * 1024,
    perMessageDeflate: false,
  });
  const active = new Map();
  sockets.on('connection', (client) => {
    let upstream,
      userId,
      bytes = 0;
    const send = (data) => {
      if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(data));
    };
    const close = () => client.close();
    let timer = setTimeout(close, 8000);
    client.on('error', close);
    client.on('close', () => {
      clearTimeout(timer);
      if (active.get(userId) === client) active.delete(userId);
      upstream?.terminate();
    });
    client.once('message', async (data, binary) => {
      try {
        if (binary || data.length > 16384 || !process.env.DEEPGRAM_API_KEY) return close();
        userId = await authenticate(JSON.parse(data.toString()));
        if (!userId || active.has(userId) || client.readyState !== WebSocket.OPEN) return close();
        active.set(userId, client);
        upstream = new WebSocket(endpoint, {
          headers: { Authorization: 'Token ' + process.env.DEEPGRAM_API_KEY },
          handshakeTimeout: 6000,
        });
        upstream.on('error', close);
        upstream.on('close', close);
        upstream.on('open', () => {
          if (client.readyState !== WebSocket.OPEN) return upstream.terminate();
          clearTimeout(timer);
          timer = setTimeout(close, 190000);
          send({ ready: true });
        });
        upstream.on('message', (raw) => {
          try {
            const event = JSON.parse(raw.toString());
            if (event.type === 'Results')
              send({ text: event.channel.alternatives[0].transcript, final: event.is_final });
            if (event.type === 'Metadata') send({ done: true });
          } catch {
            close();
          }
        });
        client.on('message', (packet, isAudio) => {
          if (upstream.readyState !== WebSocket.OPEN || upstream.bufferedAmount > 2097152)
            return close();
          if (isAudio) {
            bytes += packet.length;
            if (bytes > 25 * 1024 * 1024) return close();
            upstream.send(packet);
          } else if (packet.toString() === 'finish')
            upstream.send(JSON.stringify({ type: 'CloseStream' }));
          else close();
        });
      } catch {
        close();
      }
    });
  });
  return sockets;
}
