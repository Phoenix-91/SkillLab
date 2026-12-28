import { useEffect, useState, useRef, useCallback } from 'react';
import { useApi } from '../services/api';
export function useVoice(question, auto, onTranscript, handsFree) {
  const api = useApi();
  const [state, set] = useState(''),
    [error, fail] = useState('');
  const current = useRef(null);
  const afterSpeech = useRef(null);
  useEffect(() => {
    afterSpeech.current = handsFree ? record : null;
  });
  const stop = useCallback(() => {
    const job = current.current;
    current.current = null;
    job?.abort.abort();
    job?.dispose?.();
    set('');
  }, []);
  const play = useCallback(async () => {
    stop();
    fail('');
    const job = { abort: new AbortController() };
    current.current = job;
    set('Loading audio…');
    try {
      const blob = await api(
        '/speak',
        { text: question },
        { blob: true, signal: job.abort.signal },
      );
      if (current.current !== job) return;
      const url = URL.createObjectURL(blob);
      const sound = new Audio(url);
      job.dispose = () => {
        sound.pause();
        URL.revokeObjectURL(url);
      };
      sound.onended = () => {
        if (current.current === job) {
          stop();
          afterSpeech.current?.();
        }
      };
      sound.onerror = () => {
        if (current.current === job) {
          stop();
          fail('Audio unavailable. Read the question above.');
        }
      };
      set('Speaking');
      await sound.play();
    } catch {
      if (current.current === job) {
        stop();
        fail('Could not play audio. Select Listen to retry.');
      }
    }
  }, [api, question, stop]);
  useEffect(() => {
    if (auto) play();
    return stop;
  }, [auto, play, stop]);
  async function record() {
    if (state === 'Recording') {
      current.current.recorder.stop();
      set('Transcribing…');
      return;
    }
    stop();
    fail('');
    const job = { abort: new AbortController() };
    current.current = job;
    set('Requesting microphone…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((t) => t.stop());
      if (current.current !== job) {
        release();
        return;
      }
      job.dispose = release;
      const recorder = (job.recorder = new MediaRecorder(stream));
      const parts = [];
      let context,
        timer,
        lastSound = 0;
      const started = Date.now();
      job.dispose = () => {
        clearInterval(timer);
        release();
        context?.close().catch(() => {});
      };
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.onstop = async () => {
        if (current.current !== job) return;
        job.dispose();
        job.dispose = null;
        set('Transcribing…');
        try {
          const body = new FormData();
          body.append('audio', new Blob(parts, { type: recorder.mimeType }), 'answer.webm');
          const result = await api('/transcribe-audio', body, { signal: job.abort.signal });
          if (current.current === job) onTranscript(result.transcript);
        } catch {
          if (current.current === job)
            fail('Transcription failed. Record again or type your answer.');
        } finally {
          if (current.current === job) stop();
        }
      };
      recorder.onerror = () => {
        if (current.current === job) {
          stop();
          fail('Recording interrupted. Try again.');
        }
      };
      recorder.start();
      set('Recording');
      if (window.AudioContext) {
        context = new AudioContext();
        const analyser = context.createAnalyser();
        context.createMediaStreamSource(stream).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        timer = setInterval(() => {
          analyser.getByteFrequencyData(data);
          const now = Date.now();
          if (data.some((n) => n > 145)) lastSound = now;
          if (!lastSound && now - started > 15000) {
            stop();
            fail('No speech detected. Try recording again.');
            return;
          }
          if (
            recorder.state === 'recording' &&
            ((lastSound && now - lastSound > 4000) || now - started > 180000)
          )
            recorder.stop();
        }, 150);
      }
    } catch {
      if (current.current === job) {
        stop();
        fail('Microphone unavailable. Check browser permissions or type below.');
      }
    }
  }
  return { state, error, play, stop, record };
}
