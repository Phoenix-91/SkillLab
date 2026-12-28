import { useCallback, useEffect, useRef, useState } from 'react';

export function permissionMessage(error, device) {
  if (!navigator.mediaDevices?.getUserMedia)
    return 'Use HTTPS or localhost to access your ' + device + '.';
  if (['NotAllowedError', 'SecurityError'].includes(error.name))
    return 'Allow ' + device + ' access in browser settings and retry.';
  if (error.name === 'NotFoundError') return 'No ' + device + ' found. Connect one and try again.';
  return 'Cannot use your ' + device + '. Close other calls and retry.';
}
export function useCamera() {
  const video = useRef(null),
    request = useRef(null);
  const [state, set] = useState('off'),
    [error, fail] = useState('');
  const stop = useCallback(() => {
    const current = request.current;
    request.current = null;
    current?.stream?.getTracks().forEach((t) => t.stop());
    if (video.current) video.current.srcObject = null;
    set('off');
  }, []);
  useEffect(() => () => stop(), [stop]);
  async function toggle() {
    fail('');
    if (request.current) return stop();
    const job = {};
    request.current = job;
    set('waiting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (request.current !== job) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      job.stream = stream;
      stream.getVideoTracks()[0].onended = () => {
        if (request.current === job) {
          stop();
          fail('Camera disconnected. Try again.');
        }
      };
      video.current.srcObject = stream;
      await video.current.play();
      if (request.current === job) set('on');
    } catch (e) {
      if (request.current === job) {
        stop();
        fail(permissionMessage(e, 'camera'));
      }
    }
  }
  return { video, state, toggle, stop, error, clear: () => fail('') };
}
