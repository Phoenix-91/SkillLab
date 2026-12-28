import { memo } from 'react';

const animations = ['idle', 'wave', 'listening', 'thinking', 'speaking'];
const cache = new Map();

export function preloadAvatars() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const name of animations) {
    if (cache.has(name)) continue;
    const image = new Image();
    cache.set(name, image);
    image.src = '/' + name + '.gif';
    image.decode().catch(() => cache.delete(name));
  }
}

export const PixelAvatar = memo(function PixelAvatar({ state = 'idle', size = 44, live = false }) {
  // Keep all room sprites mounted so changing turns only toggles visibility.
  return (
    <span className="pixel-avatar" style={{ width: size, height: size }} aria-hidden="true">
      {(live ? animations : [state]).map((name) => (
        <picture key={name} hidden={name !== state}>
          <source media="(prefers-reduced-motion: reduce)" srcSet="/nova.svg" />
          <img src={'/' + name + '.gif'} alt="" />
        </picture>
      ))}
    </span>
  );
});
