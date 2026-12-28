import { PixelIcon } from './PixelIcon';
import { novaState } from '../utils/pixel';
import { PixelAvatar, Scene, MotionToggle } from './PixelAvatar';
import { useEffect, useState } from 'react';
import {
  Mic,
  MicOff,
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
    let mounted = true;
    queueMicrotask(() => {
      if (mounted) check();
    });
    const timer = setInterval(check, 30000);
    window.addEventListener('online', check);
    window.addEventListener('offline', disconnect);
    return () => {
      mounted = false;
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
      <MotionToggle />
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
  const state = novaState(audio, busy, greeting);
  const label = {
    idle: 'Waiting',
    wave: 'Introduction',
    listening: 'Listening',
    thinking: 'Thinking',
    speaking: 'Speaking',
  }[state];
  return (
    <section className="participants" aria-label="Participants">
      <article className="participant interviewer" data-state={state}>
        {/* Keep scenery confined to the introduction, away from the active call. */}
        {state === 'wave' && <Scene name="observatory" className="room-scene" />}
        <span className="ai-state" role="status">
          <i />
          {busy === 'Saving' ? 'Saving' : label}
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
          <PixelAvatar live state={state} size="72%" />
        </div>
        <div className="participant-label">
          <strong>Nova</strong> <span>AI interviewer</span>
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
          <div className="profile-image">
            <PixelIcon name="user" />
          </div>
        )}
        <span ref={audio.meter} className="mic-level" hidden={!recording} aria-hidden="true">
          <i />
        </span>
        <div className="participant-label">
          {recording ? <Mic /> : <MicOff />}
          <span title={user?.fullName}>
            {user?.fullName || user?.firstName || user?.username || 'Candidate'} (You)
          </span>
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
            <PixelIcon name="mic" off={!recording} />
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
            <PixelIcon name="camera" off={camera.state !== 'on'} />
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
