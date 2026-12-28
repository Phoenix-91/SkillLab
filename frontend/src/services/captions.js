import { base } from './api.js';

export function openCaptions(id, getToken, show) {
  let socket,
    ready = false,
    closed = false,
    finished = false,
    committed = '',
    resolve,
    timeout;
  const result = new Promise((done) => {
    resolve = done;
  });
  const queue = [];
  function close(value = '') {
    if (closed) return;
    closed = true;
    clearTimeout(timeout);
    queue.length = 0;
    socket?.close();
    resolve(value);
  }
  const url = new URL(base + '/interviews/captions', location.href);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  getToken()
    .then((token) => {
      if (closed || !token) return close();
      socket = new WebSocket(url);
      socket.onopen = () => socket.send(JSON.stringify({ token, id }));
      socket.onmessage = ({ data }) => {
        if (closed) return;
        const event = JSON.parse(data);
        if (event.ready) {
          ready = true;
          for (const item of queue) socket.send(item);
          queue.length = 0;
        } else if (event.done) close(committed);
        else if (typeof event.text === 'string') {
          const words = (committed + ' ' + event.text).trim();
          if (event.final) committed = words;
          show(words);
        }
      };
      socket.onerror = socket.onclose = () => close();
    })
    .catch(() => close());
  function push(item) {
    if (closed) return;
    if (ready && socket.readyState === WebSocket.OPEN) socket.send(item);
    else if (queue.length < 64) queue.push(item);
    else close();
  }
  return {
    push,
    close,
    finish() {
      if (!finished && !closed) {
        finished = true;
        push('finish');
        timeout = setTimeout(() => close(), 2500);
      }
      return result;
    },
  };
}
