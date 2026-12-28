import { PixelIcon } from '../components/PixelIcon';
import { preloadAvatars } from '../components/PixelAvatar';
import { useEffect, useState, useRef } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { PhoneOff, X } from 'lucide-react';
import { useApi, useDraft, useResource } from '../services/api';
import { useCamera } from '../hooks/useCamera';
import { useVoice } from '../hooks/useVoice';
import { Participants, RoomStatus, IconControl } from '../components/RoomMedia';
import { Transcript } from '../components/Transcript';
import { Resource, Confirm, Wordmark } from '../components/UI';
import './room.css';

function Room({ session, reload }) {
  const room = useRef(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const resize = () => {
      room.current?.classList.toggle(
        'keyboard',
        view.height < window.innerHeight * 0.77 && view.scale === 1,
      );
      room.current?.style.setProperty('--visible-height', view.height + 'px');
    };
    resize();
    view.addEventListener('resize', resize);
    return () => view.removeEventListener('resize', resize);
  }, []);
  const api = useApi(),
    go = useNavigate(),
    camera = useCamera();
  const [history, update] = useState(session.qaHistory);
  const { jobRole, _id } = session;
  const count = history.length;
  const [draft, saveDraft] = useDraft('room:' + _id, {});
  const answer = draft.turn === count ? draft.text : '';
  const location = useLocation();
  const [greeting, greet] = useState(!!location.state?.greeting && count === 1 && !answer);
  const write = (text) => {
    greet(false);
    saveDraft({ turn: count, text });
  };
  const [voice, setVoice] = useDraft('voice', false);
  const [handsFree, toggle] = useState(false);
  const [error, fail] = useState(''),
    [pending, setPending] = useState(null),
    [partial, show] = useState('');
  const [dialog, ask] = useState(''),
    [saving, save] = useState(false),
    [collapsed, collapse] = useState(false);
  const request = useRef(null);
  const ending = useRef(false);
  const [retryEnd, setRetryEnd] = useState(null);
  const busy = saving ? 'Saving' : pending ? 'Thinking' : '';
  const audio = useVoice({
    id: _id,
    question: history.at(-1).question,
    auto: (voice || handsFree) && !saving && !retryEnd,
    handsFree: handsFree && !dialog,
    onTranscript: (text) => {
      const combined = (answer + ' ' + text).trim();
      write(combined);
      if (handsFree && !dialog && combined) send(combined);
    },
  });
  useEffect(() => {
    if (audio.state !== 'idle' || busy) greet(false);
    else if (greeting) {
      const timer = setTimeout(() => greet(false), 3500);
      return () => clearTimeout(timer);
    }
  }, [audio.state, busy, greeting]);
  useEffect(() => {
    const confirmExit = (event) => {
      if (
        ending.current ||
        request.current ||
        answer ||
        audio.state !== 'idle' ||
        camera.state === 'on'
      ) {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    window.addEventListener('beforeunload', confirmExit);
    return () => window.removeEventListener('beforeunload', confirmExit);
  }, [answer, audio.state, camera.state]);
  useEffect(() => () => request.current?.abort(), []);
  const locked = !!busy || ['recording', 'requesting', 'transcribing'].includes(audio.state);
  const mic = () => {
    if (!busy && audio.state !== 'transcribing') {
      if (audio.state === 'requesting') audio.stop();
      else audio.record();
    }
  };
  useEffect(() => {
    function shortcut(e) {
      if (dialog || saving || ending.current || e.repeat || !e.altKey || e.ctrlKey || e.metaKey)
        return;
      if (!['KeyM', 'KeyC'].includes(e.code)) return;
      e.preventDefault();
      if (e.code === 'KeyM') mic();
      else camera.toggle();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });
  async function send(text) {
    if (!text || request.current || ending.current) return;
    setRetryEnd(null);
    if (text.length > 6000) {
      fail('Shorten your answer to 6,000 characters.');
      return;
    }
    const job = (request.current = new AbortController());
    audio.stop();
    fail('');
    show('');
    setPending({ text, time: new Date() });
    const start = performance.now();
    let first = true;
    try {
      const result = await api(
        '/interviews/message',
        { sessionId: _id, userAnswer: text, questionNumber: count },
        {
          signal: job.signal,
          show: (value) => {
            if (job.signal.aborted) return;
            show(value);
            if (first) {
              first = false;
              requestAnimationFrame(() =>
                performance.measure('SkillLab first response frame', { start }),
              );
            }
          },
        },
      );
      if (job.signal.aborted) return;
      write('');
      if (result.shouldEnd) {
        camera.stop();
        go('/report/' + _id, { replace: true, state: { completed: true } });
        return;
      }
      update([
        ...history.slice(0, -1),
        { ...history.at(-1), answer: text, answeredAt: result.answeredAt },
        { question: result.question, timestamp: result.timestamp },
      ]);
    } catch (e) {
      if (!job.signal.aborted) {
        fail(e.message);
        toggle(false);
      }
    } finally {
      if (request.current === job) {
        request.current = null;
        setPending(null);
        show('');
      }
    }
  }
  function openEnd() {
    ask('end');
  }
  async function finish() {
    if (ending.current) return;
    ending.current = true;
    const finalAnswer = pending?.text ?? retryEnd?.answer;
    ask('');
    request.current?.abort();
    request.current = null;
    camera.stop();
    audio.stop();
    toggle(false);
    save(true);
    fail('');
    show('');
    setPending(null);
    try {
      const data = await api('/interviews/end', {
        sessionId: _id,
        questionNumber: count,
        userAnswer: finalAnswer,
      });
      write('');
      go('/report/' + _id, {
        replace: true,
        state: { completed: true, empty: data.answered === false },
      });
    } catch (e) {
      ending.current = false;
      setRetryEnd({ answer: finalAnswer });
      fail(e.message);
      save(false);
    }
  }
  const clear = () => {
    camera.clear();
    audio.clear();
    fail('');
  };
  useEffect(() => {
    if (error || audio.error || camera.error) collapse(false);
  }, [error, audio.error, camera.error]);
  const message = error || audio.error || camera.error;
  const notice = message ? (
    <div className="room-alert" role="alert">
      {message}
      {retryEnd && error ? (
        <button onClick={finish}>Retry save</button>
      ) : (
        error && <button onClick={reload}>Reload</button>
      )}
      <IconControl label="Dismiss error" onClick={clear}>
        <X />
      </IconControl>
    </div>
  ) : null;
  return (
    <div ref={room} className={'call-room' + (collapsed ? ' folded' : '')}>
      <header className="room-top">
        <div>
          <PixelIcon name="star" />
          <strong><Wordmark /></strong>
          <span title={jobRole}>{jobRole}</span>
        </div>
        <RoomStatus startedAt={session.startedAt || session.createdAt} />
      </header>
      <div className="room-grid">
        <Participants
          {...{ greeting, audio, camera, busy, locked, handsFree, voice, setVoice, mic }}
          changeMode={() => {
            audio.stop();
            if (handsFree) toggle(false);
            else ask('voice');
          }}
        />
        <div className="conversation">
          <Transcript
            {...{ history, pending, partial, answer, write, locked, collapsed, notice }}
            caption={audio.caption}
            toggle={() => collapse(!collapsed)}
            submit={() => {
              if (!locked) send(answer.trim());
            }}
          />
          <button className="end-call" disabled={saving} onClick={openEnd}>
            <PhoneOff />
            {saving ? 'Saving…' : 'End Interview'}
          </button>
        </div>
      </div>
      {dialog === 'end' && (
        <Confirm
          className="end-dialog"
          title="End this interview?"
          action="End Interview"
          close={() => ask('')}
          confirm={finish}
        >
          {pending || retryEnd?.answer
            ? 'Your submitted response will be saved.'
            : count > 1
              ? 'Submitted answers will be saved for feedback.'
              : 'There are no submitted answers to score yet.'}{' '}
          Unsent drafts and unfinished recordings will be discarded.
        </Confirm>
      )}
      {dialog === 'voice' && (
        <Confirm
          title="Enable hands-free mode?"
          action="Enable"
          close={() => ask('')}
          confirm={() => {
            ask('');
            toggle(true);
            if (voice) audio.play();
          }}
        >
          Nova will read each question and open your microphone after playback. Responses submit
          automatically after four seconds of silence.
        </Confirm>
      )}
    </div>
  );
}
export default function Interview() {
  const { sessionId } = useParams();
  useEffect(preloadAvatars, []);
  const state = useResource('/interviews/' + sessionId);
  return (
    <Resource state={state}>
      {(data) =>
        data.status === 'completed' ? (
          <Navigate replace to={'/report/' + sessionId} />
        ) : (
          <Room session={data} reload={state.retry} />
        )
      }
    </Resource>
  );
}
