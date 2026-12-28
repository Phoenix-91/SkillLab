export const sprites = ['idle', 'wave', 'listening', 'thinking', 'speaking'];
const assets = {};
function register(names, folder, width, height) {
  for (const name of names) assets[name] = { src: folder + name + '.gif', width, height };
}
register(sprites, '/', 256, 256);
register(['valley'], '/', 640, 360);
register(['lighthouse', 'windmill', 'lanterns', 'observatory', 'waterfall'], '/nex2/', 320, 180);
register(['workflow'], '/nex2/', 360, 100);
register(['love', 'victory', 'butterfly', 'sleepy'], '/nex2/', 96, 80);
export { assets };

export function novaState({ state, speaking }, busy, greeting) {
  if (busy || state === 'loading' || state === 'transcribing') return 'thinking';
  if (state === 'playing') return 'speaking';
  if (state === 'recording' && speaking) return 'listening';
  return greeting && state === 'idle' ? 'wave' : 'idle';
}
export function historyAction(session) {
  if (session.status === 'active') return { label: 'Continue', to: '/interview/' + session._id };
  return {
    label: session.reportStatus === 'failed' ? 'Retry feedback' : 'Feedback',
    to: '/report/' + session._id,
    state: { empty: !session.report && session.answeredCount === 0 },
  };
}
export function badges(sessions) {
  const finished = sessions.filter((s) => s.status === 'completed').length;
  return [
    ['flag', 'First session', sessions.length > 0],
    ['medal', 'Interview complete', finished > 0],
    ['trophy', 'Three interviews', finished >= 3],
  ];
}
export const previews = ['Set your role', 'Practice aloud', 'Review feedback'];
export function nextTab(index, key, count) {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  if (key === 'ArrowLeft') return (index + count - 1) % count;
  if (key === 'ArrowRight') return (index + 1) % count;
  return index;
}
