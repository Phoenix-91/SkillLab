import { PixelAvatar } from './PixelAvatar';
import { useEffect, useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Radio,
  Clock3,
  Signal,
  SignalZero,
  Pause,
  Play,
} from 'lucide-react';
import { useUser } from '@clerk/react';
import { base } from '../services/api';

function secondsSince(start) {
  return Math.max(0, Math.floor((Date.now() - Date.parse(start)) / 1000)) || 0;
}
export function RoomStatus({ startedAt }) {
  const read = () => secondsSince(startedAt);
  const [elapsed, set] = useState(read);
  const [online, status] = useState(null);
  useEffect(() => {
    const tick = setInterval(() => set(secondsSince(startedAt)), 1000);
    let controller;
    const check = async () => {
      controller?.abort();
      const current = (controller = new AbortController());
      try {
        const res = await fetch(base + '/health', {
          signal: AbortSignal.any([current.signal, AbortSignal.timeout(6000)]),
          cache: 'no-store',
        });
        const body = await res.json();
        if (!current.signal.aborted)
          status(res.ok && body.mongo === 'connected' && body.aiService === 'reachable');
      } catch {
        if (!current.signal.aborted) status(false);
      }
    };
    const disconnect = () => {
      controller?.abort();
      status(false);
    };
    check();
    const timer = setInterval(check, 30000);
    window.addEventListener('online', check);
    window.addEventListener('offline', disconnect);
    return () => {
      controller?.abort();
      clearInterval(timer);
      clearInterval(tick);
      window.removeEventListener('online', check);
      window.removeEventListener('offline', disconnect);
    };
  }, [startedAt]);
  const time = [
    ...(elapsed >= 3600 ? [Math.floor(elapsed / 3600)] : []),
    Math.floor(elapsed / 60) % 60,
    elapsed % 60,
  ]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
  return (
    <div className="room-status">
      <span role="status" className={online ? 'connected' : ''}>
        {online ? <Signal /> : <SignalZero />}
        {online === null ? 'Checking' : online ? 'Connected' : 'Offline'}
      </span>
      <time title="Interview duration">
        <Clock3 />
        {time}
      </time>
    </div>
  );
}
export function IconControl({ label, shortcut, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label + (shortcut ? ' (' + shortcut + ')' : '')}
      aria-keyshortcuts={shortcut}
      {...props}
    >
      {children}
    </button>
  );
}
export function Participants({
  greeting,
  audio,
  camera,
  busy,
  locked,
  handsFree,
  changeMode,
  voice,
  setVoice,
  mic,
}) {
  const { user } = useUser();
  const recording = audio.state === 'recording';
  const playing = ['playing', 'loading'].includes(audio.state);
  let state = greeting ? 'wave' : 'idle';
  if (busy || audio.state === 'loading' || audio.state === 'transcribing') state = 'thinking';
  else if (audio.state === 'playing') state = 'speaking';
  else if (recording && audio.speaking) state = 'listening';
  const [broken, setBroken] = useState(false);
  return (
    <section className="participants" aria-label="Participants">
      <article className="participant interviewer" data-state={state}>
        <span className="ai-state" role="status">
          <i />
          {state === 'wave' ? 'Greeting' : state}
        </span>
        <div className="room-buttons ai-buttons">
          <IconControl
            label={playing ? 'Stop playback' : 'Play question'}
            disabled={locked && !playing}
            onClick={playing ? audio.stop : audio.play}
          >
            {playing ? <Pause /> : <Play />}
          </IconControl>
          <IconControl
            label={voice ? 'Disable automatic playback' : 'Read questions aloud'}
            aria-pressed={voice}
            disabled={!!busy || handsFree || (locked && !playing)}
            onClick={() => {
              audio.stop();
              setVoice(!voice);
            }}
          >
            {voice ? <Volume2 /> : <VolumeX />}
          </IconControl>
        </div>
        <div className="robot-stage">
          <canvas ref={audio.canvas} width="520" height="520" aria-hidden="true" />
          <PixelAvatar live state={state} size="60%" />
        </div>
        <div className="participant-label">
          <img width="23" height="23" src="/nova.svg" alt="" />
          AI Interviewer
        </div>
      </article>
      <article
        className={'participant candidate' + (recording && audio.speaking ? ' speaking' : '')}
      >
        <video
          muted
          autoPlay
          playsInline
          ref={camera.video}
          hidden={camera.state !== 'on'}
          aria-label="Mirrored camera preview"
        />
        {camera.state !== 'on' && (
          <div ref={audio.meter} className="profile-image">
            {user?.imageUrl && !broken ? (
              <img src={user.imageUrl} alt="" onError={() => setBroken(true)} />
            ) : (
              <span>{(user?.firstName || user?.username || 'You')[0].toUpperCase()}</span>
            )}
          </div>
        )}
        <div className="participant-label">
          {recording ? <Mic /> : <MicOff />}
          <span>{user?.fullName || user?.firstName || user?.username || 'Candidate'} (You)</span>
        </div>
        <div className="room-buttons device-buttons">
          <IconControl
            shortcut="Alt+M"
            label={
              recording
                ? 'Mute microphone'
                : audio.state === 'requesting'
                  ? 'Cancel microphone request'
                  : 'Unmute microphone'
            }
            aria-pressed={recording}
            disabled={!!busy || audio.state === 'transcribing'}
            onClick={mic}
          >
            {recording ? <Mic /> : <MicOff />}
          </IconControl>
          <IconControl
            shortcut="Alt+C"
            label={
              camera.state === 'off'
                ? 'Turn camera on'
                : camera.state === 'waiting'
                  ? 'Cancel camera request'
                  : 'Turn camera off'
            }
            aria-pressed={camera.state === 'on'}
            disabled={busy === 'Saving'}
            onClick={camera.toggle}
          >
            {camera.state === 'on' ? <Video /> : <VideoOff />}
          </IconControl>
          <IconControl
            label={handsFree ? 'Disable hands-free mode' : 'Enable hands-free mode'}
            aria-pressed={handsFree}
            disabled={!!busy || (!handsFree && locked)}
            onClick={changeMode}
          >
            <Radio />
          </IconControl>
        </div>
        <span className="media-hint" role="status">
          {camera.state === 'waiting'
            ? 'Requesting camera…'
            : audio.state === 'requesting'
              ? 'Requesting microphone…'
              : audio.state === 'transcribing'
                ? 'Transcribing…'
                : recording
                  ? audio.speaking
                    ? 'Speaking'
                    : 'Mic on'
                  : handsFree
                    ? 'Hands-free'
                    : ''}
        </span>
      </article>
    </section>
  );
}
