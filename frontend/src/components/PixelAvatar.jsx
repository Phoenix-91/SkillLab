import { memo, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Play, Pause } from 'lucide-react';
import { assets, sprites } from '../utils/pixel';

const media = matchMedia('(prefers-reduced-motion: reduce)');
const preference = 'nexus:pause';
let explicit;
try {
  explicit = localStorage.getItem(preference);
} catch {
  /* Private browsing */
}
const listeners = new Set();
function paused() {
  return explicit == null ? media.matches : explicit === 'true';
}
function notify() {
  document.documentElement.dataset.paused = String(paused());
  listeners.forEach((fn) => fn());
}
media.addEventListener('change', notify);
notify();
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function usePaused() {
  return useSyncExternalStore(subscribe, paused);
}
export function MotionToggle() {
  const off = usePaused();
  const label = off ? 'Resume animations' : 'Pause animations';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="motion"
      onClick={() => {
        explicit = String(!off);
        try {
          localStorage.setItem(preference, explicit);
        } catch {
          /* Still works for this visit */
        }
        notify();
      }}
    >
      {off ? <Play /> : <Pause />}
    </button>
  );
}

const cache = new Map();
export function preloadAvatars() {
  if (paused()) return;
  for (const name of [...sprites, 'victory']) {
    if (cache.has(name)) continue;
    const image = new Image();
    cache.set(name, image);
    image.src = assets[name].src;
    image.decode().catch(() => cache.delete(name));
  }
}

export const Scene = memo(function Scene({
  name,
  className = '',
  alt = '',
  defer = false,
  priority = false,
  freeze = false,
}) {
  const still = usePaused() || freeze;
  const { src, width, height } = assets[name];
  const slot = useRef(null),
    canvas = useRef(null);
  const [visible, show] = useState(!defer);
  const [failed, fail] = useState('');
  useEffect(() => {
    if (!defer) return;
    const observer = new IntersectionObserver(([entry]) => show(entry.isIntersecting), {
      rootMargin: '64px',
    });
    observer.observe(slot.current);
    return () => observer.disconnect();
  }, [defer]);
  useEffect(() => {
    if (!visible || !still || failed === src) return;
    const image = new Image();
    image.onload = () => canvas.current?.getContext('2d')?.drawImage(image, 0, 0);
    image.onerror = () => fail(src);
    image.src = src;
    return () => {
      image.onload = image.onerror = null;
    };
  }, [still, visible, src, failed]);
  return (
    <span
      ref={slot}
      className={'scene ' + className}
      style={{ aspectRatio: width + '/' + height }}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={!alt}
    >
      {failed === src ? (
        <span className="fallback">{alt || '✦'}</span>
      ) : (
        visible &&
        (still ? (
          <canvas ref={canvas} width={width} height={height} />
        ) : (
          <img
            src={src}
            width={width}
            height={height}
            fetchpriority={priority ? 'high' : 'auto'}
            alt=""
            onError={() => fail(src)}
          />
        ))
      )}
    </span>
  );
});
export const PixelAvatar = memo(function PixelAvatar({ state = 'idle', size = 44, live = false, freeze = false }) {
  const still = usePaused();
  const { width, height } = assets[state];
  return (
    <span
      className="pixel-avatar"
      style={{ width: size, aspectRatio: width + '/' + height }}
      aria-hidden="true"
    >
      {live && !still ? (
        sprites.map((name) => (
          <span key={name} hidden={name !== state}>
            <Scene name={name} />
          </span>
        ))
      ) : (
        <Scene name={state} freeze={freeze} />
      )}
    </span>
  );
});

// A short acknowledgement never holds up the next route.
export function Celebration({ name, event }) {
  const [open, set] = useState(false);
  useEffect(() => {
    if (!event) return;
    const id = 'nexus:seen:' + name + (name === 'victory' ? ':' + event : '');
    try {
      if (sessionStorage.getItem(id) === String(event)) return;
    } catch {
      /* Storage optional */
    }
    const frame = requestAnimationFrame(() => {
      try {
        sessionStorage.setItem(id, String(event));
      } catch {
        /* Storage optional */
      }
      set(true);
    });
    const timer = setTimeout(() => set(false), 3200);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [name, event]);
  return open ? (
    <div className="toast" role="status">
      <PixelAvatar state={name} size={88} />
      {name === 'love' ? 'Settings saved' : 'Interview complete'}
    </div>
  ) : null;
}
