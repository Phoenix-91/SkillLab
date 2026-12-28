import { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '@clerk/react';
import { useApi } from '../services/api';
import { openCaptions } from '../services/captions';
import { permissionMessage } from './useCamera';

function monitor(context, source, element, onLevel) {
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.64;
  source.connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  const canvas = element?.getContext('2d');
  let frame;
  function draw() {
    if (onLevel) {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const v of samples) sum += v * v;
      onLevel(Math.sqrt(sum / samples.length));
    }
    if (canvas) {
      analyser.getByteFrequencyData(bins);
      const size = element.width,
        mid = size / 2;
      canvas.clearRect(0, 0, size, size);
      canvas.lineWidth = 4;
      canvas.lineCap = 'round';
      canvas.strokeStyle = '#52bbff';
      canvas.beginPath();
      for (let i = 0; i < 96; i++) {
        const a = (i * Math.PI) / 48;
        const amplitude = bins[Math.min(i, 96 - i)] / 255;
        const inner = mid * 0.74,
          outer = inner + amplitude * mid * 0.24;
        if (amplitude < 0.02) continue;
        canvas.moveTo(mid + Math.cos(a) * inner, mid + Math.sin(a) * inner);
        canvas.lineTo(mid + Math.cos(a) * outer, mid + Math.sin(a) * outer);
      }
      canvas.stroke();
    }
    frame = requestAnimationFrame(draw);
  }
  draw();
  return () => {
    cancelAnimationFrame(frame);
    canvas?.clearRect(0, 0, element.width, element.height);
    source.disconnect();
    analyser.disconnect();
  };
}

export function useVoice({ id, question, auto, handsFree, onTranscript }) {
  const api = useApi(),
    { getToken } = useAuth();
  const playbackCache = useRef(null);
  const canvas = useRef(null),
    meter = useRef(null),
    current = useRef(null),
    latest = useRef(null);
  const [state, set] = useState('idle'),
    [error, fail] = useState(''),
    [caption, show] = useState(''),
    [speaking, talk] = useState(false);
  const stop = useCallback(() => {
    const job = current.current;
    current.current = null;
    job?.abort.abort();
    job?.release?.();
    job?.live?.close();
    show('');
    set('idle');
    talk(false);
  }, []);
  const play = useCallback(async () => {
    stop();
    fail('');
    const job = { abort: new AbortController() };
    current.current = job;
    set('loading');
    let context, sound, url, disconnect;
    job.release = () => {
      sound?.pause();
      disconnect?.();
      if (url) URL.revokeObjectURL(url);
      context?.close().catch(() => {});
    };
    try {
      context = new AudioContext();
      context.resume().catch(() => {});
      const blob =
        playbackCache.current?.question === question
          ? playbackCache.current.blob
          : await api('/speak', { text: question }, { blob: true, signal: job.abort.signal });
      if (current.current !== job) return;
      playbackCache.current = { question, blob };
      url = URL.createObjectURL(blob);
      sound = new Audio(url);
      const source = context.createMediaElementSource(sound);
      sound.onplaying = () => {
        if (current.current !== job) return;
        if (context.state !== 'running') {
          stop();
          fail('Playback paused by browser. Press Play to listen.');
          return;
        }
        set('playing');
        disconnect?.();
        source.connect(context.destination);
        disconnect = monitor(context, source, canvas.current);
      };
      sound.onwaiting = () => {
        if (current.current === job) set('loading');
      };
      sound.onpause = () => {
        if (current.current === job && !sound.ended) stop();
      };
      sound.onended = () => {
        if (current.current !== job) return;
        stop();
        if (latest.current.handsFree) latest.current.record();
      };
      sound.onerror = () => {
        if (current.current === job) {
          playbackCache.current = null;
          stop();
          fail('Audio unavailable. Press Play to retry.');
        }
      };
      await sound.play();
    } catch {
      if (current.current === job) {
        stop();
        fail('Playback failed. Press Play to retry.');
      }
    }
  }, [api, question, stop]);
  useEffect(() => {
    let active = true;
    if (auto)
      Promise.resolve().then(() => {
        if (active) play();
      });
    return () => {
      active = false;
      stop();
    };
  }, [auto, play, stop]);

  async function record() {
    const existing = current.current;
    if (existing?.recorder?.state === 'recording') {
      existing.recorder.stop();
      set('transcribing');
      return;
    }
    stop();
    fail('');
    const job = { abort: new AbortController() };
    current.current = job;
    set('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      const release = () => stream.getTracks().forEach((t) => t.stop());
      if (current.current !== job) {
        release();
        return;
      }
      job.release = release;
      const recorder = (job.recorder = new MediaRecorder(stream));
      const parts = [];
      let lastSound = 0,
        timer,
        disconnect,
        context;
      const started = Date.now();
      job.release = () => {
        clearInterval(timer);
        disconnect?.();
        release();
        context?.close().catch(() => {});
        meter.current?.style.setProperty('--level', 0);
      };
      context = new AudioContext();
      context.resume().catch(() => {});
      disconnect = monitor(context, context.createMediaStreamSource(stream), null, (level) => {
        const now = Date.now();
        if (level > 0.023) lastSound = now;
        meter.current?.style.setProperty('--level', Math.min(1, level * 7));
        const active = !!lastSound && now - lastSound < 250;
        if (job.talking !== active) {
          job.talking = active;
          talk(active);
        }
      });
      if (!recorder.mimeType.includes('mp4'))
        job.live = openCaptions(id, getToken, (text) => {
          if (current.current === job) show(text);
        });
      recorder.ondataavailable = (e) => {
        if (e.data.size && current.current === job) {
          parts.push(e.data);
          job.live?.push(e.data);
        }
      };
      recorder.onstop = async () => {
        if (current.current !== job) return;
        job.release();
        job.release = null;
        talk(false);
        set('transcribing');
        try {
          let text = await job.live?.finish();
          if (current.current !== job) return;
          if (!text) {
            const body = new FormData();
            body.append('audio', new Blob(parts, { type: recorder.mimeType }), 'answer.webm');
            text = (await api('/transcribe-audio', body, { signal: job.abort.signal })).transcript;
          }
          if (current.current === job) {
            stop();
            latest.current.onTranscript(text.trim());
          }
        } catch {
          if (current.current === job) {
            stop();
            fail('Could not transcribe audio. Try again or type instead.');
          }
        }
      };
      recorder.onerror = () => {
        if (current.current === job) {
          stop();
          fail('Recording interrupted. Retry or type your answer.');
        }
      };
      stream.getAudioTracks()[0].onended = () => {
        if (current.current === job) {
          stop();
          fail('Microphone disconnected.');
        }
      };
      recorder.start(180);
      set('recording');
      timer = setInterval(() => {
        if (recorder.state !== 'recording') return;
        const now = Date.now();
        if (!lastSound && now - started > 15000) {
          stop();
          fail('No speech detected. Turn on your microphone to retry.');
          return;
        }
        if ((lastSound && now - lastSound > 4000) || now - started > 180000) recorder.stop();
      }, 120);
    } catch (e) {
      if (current.current === job) {
        stop();
        fail(permissionMessage(e, 'microphone'));
      }
    }
  }
  useEffect(() => {
    latest.current = { record, handsFree, onTranscript };
  });
  return {
    state,
    play,
    record,
    stop,
    speaking,
    canvas,
    meter,
    caption,
    error,
    clear: () => fail(''),
  };
}
