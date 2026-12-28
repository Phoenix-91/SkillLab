import { useAuth } from '@clerk/react';
import { useCallback, useEffect, useState, useRef } from 'react';
export const base = (import.meta.env?.VITE_API_URL || 'http://localhost:5000/api').replace(
  /\/$/,
  '',
);
export async function readTurn(stream, show) {
  let buffer = '',
    text = '',
    result;
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        const event = JSON.parse(line);
        if (event.delta) {
          text += event.delta;
          show(text);
        }
        if (typeof event.shouldEnd === 'boolean') result = event;
      }
    }
    if (!result) throw Error('Connection interrupted. Retry or reload your session.');
    return result;
  } finally {
    reader.releaseLock();
  }
}
export function useApi() {
  const { getToken } = useAuth();
  const token = useRef(getToken);
  useEffect(() => {
    token.current = getToken;
  }, [getToken]);
  const pending = useRef(new Set());
  useEffect(() => {
    const set = pending.current;
    return () => {
      for (const c of set) c.abort();
    };
  }, []);
  return useCallback(async (path, body, { signal, blob, show } = {}) => {
    const c = new AbortController();
    pending.current.add(c);
    const multipart = body instanceof FormData;
    try {
      const jwt = await token.current();
      if (!jwt) throw Error('Sign in again to continue.');
      const response = await fetch(base + path, {
        method: body ? 'POST' : 'GET',
        signal: AbortSignal.any([
          c.signal,
          AbortSignal.timeout(110000),
          ...(signal ? [signal] : []),
        ]),
        headers: {
          Authorization: 'Bearer ' + jwt,
          ...(show ? { Accept: 'application/x-ndjson' } : {}),
          ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}),
        },
        body: multipart ? body : JSON.stringify(body),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw Error(data.message || data.error || 'Request failed. Please retry.');
      }
      if (blob) return await response.blob();
      if (show && response.headers.get('content-type')?.includes('ndjson'))
        return await readTurn(response.body, show);
      return await response.json();
    } finally {
      pending.current.delete(c);
    }
  }, []);
}
export function useResource(path) {
  const call = useApi();
  const [version, setVersion] = useState(0);
  const [state, set] = useState({});
  useEffect(() => {
    const c = new AbortController();
    set({});
    if (path)
      Promise.resolve()
        .then(() => !c.signal.aborted && call(path, undefined, { signal: c.signal }))
        .then((data) => {
          if (!c.signal.aborted) set({ path, data });
        })
        .catch((e) => {
          if (!c.signal.aborted) set({ path, error: e.message });
        });
    return () => c.abort();
  }, [path, version, call]);
  return { ...(state.path === path ? state : {}), retry: () => setVersion((n) => n + 1) };
}
export function useDraft(name, initial = '') {
  const { userId } = useAuth();
  const key = 'nexus:' + userId + ':' + name;
  const [draft, set] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  function update(value) {
    set(value);
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  return [draft, update];
}
