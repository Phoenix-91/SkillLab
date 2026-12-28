import { PixelIcon } from './PixelIcon';
import { PixelAvatar, usePaused } from './PixelAvatar';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ChevronDown, ChevronUp } from 'lucide-react';
import { IconControl } from './RoomMedia';
import { QUESTION_COUNT } from '../utils/constants';

function Line({ candidate, time, children, live }) {
  const stamp = time && new Date(time);
  return (
    <div className={'turn ' + (candidate ? 'human' : 'machine')}>
      <div>
        {candidate ? <PixelIcon name="user" /> : <PixelAvatar size={28} freeze />}
        <b>{candidate ? 'You' : 'Nova'}</b>
        {stamp && (
          <time dateTime={stamp.toISOString()}>
            {stamp.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
          </time>
        )}
      </div>
      <p>
        {children}
        {live && <span className="caret" />}
      </p>
    </div>
  );
}
export function Transcript({
  history,
  pending,
  partial,
  caption,
  answer,
  write,
  submit,
  locked,
  collapsed,
  toggle,
  notice,
}) {
  const paused = usePaused();
  const box = useRef(null),
    following = useRef(true),
    field = useRef(null);
  const initialized = useRef(false);
  const scrolling = useRef(false);
  const previousTop = useRef(0);
  const [away, setAway] = useState(false);
  const [arrival, setArrival] = useState(null);
  function latest(smooth) {
    const el = box.current;
    previousTop.current = el.scrollTop;
    scrolling.current = smooth && el.scrollHeight - el.clientHeight > el.scrollTop + 1;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: !smooth ? 'instant' : 'smooth',
    });
    following.current = true;
    setAway(false);
  }
  const hasNotice = !!notice;
  useEffect(() => {
    if (!partial && !caption) setArrival(null);
    else setArrival((t) => t || new Date());
    if (following.current && box.current.clientHeight) {
      latest(initialized.current && !paused && !partial && !caption);
      initialized.current = true;
    }
  }, [history, pending, partial, caption, collapsed, paused, hasNotice]);
  useEffect(() => {
    const input = field.current;
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 112) + 'px';
  }, [answer, collapsed]);
  return (
    <section className="transcript">
      <header>
        <h1>
          <PixelIcon name="chat" />
          Live Transcript
        </h1>
        <span>
          Question {history.length}/{QUESTION_COUNT}
        </span>
        <IconControl
          label={collapsed ? 'Expand transcript' : 'Collapse transcript'}
          aria-expanded={!collapsed}
          className="collapse"
          onClick={toggle}
        >
          {collapsed ? <ChevronUp /> : <ChevronDown />}
        </IconControl>
      </header>
      <div className="feed-shell">
        <div
          className="feed"
          role="log"
          aria-label="Interview conversation"
          tabIndex={0}
          ref={box}
          onWheel={(e) => {
            if (e.deltaY < 0) scrolling.current = following.current = false;
          }}
          onPointerDown={() => {
            scrolling.current = false;
          }}
          onKeyDown={() => {
            scrolling.current = false;
          }}
          onScroll={(e) => {
            const el = e.currentTarget;
            const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
            const upward = el.scrollTop < previousTop.current;
            previousTop.current = el.scrollTop;
            if (!upward && scrolling.current && distance > 1) return;
            scrolling.current = false;
            following.current = distance < 45;
            setAway(!following.current);
          }}
        >
          {history.map((q, i) => (
            <div key={i}>
              <Line time={q.timestamp}>{q.question}</Line>
              {q.answer && (
                <Line candidate time={q.answeredAt}>
                  {q.answer}
                </Line>
              )}
            </div>
          ))}
          {caption && (
            <Line candidate live time={arrival}>
              {caption}
            </Line>
          )}
          {pending && (
            <Line candidate time={pending.time}>
              {pending.text}
            </Line>
          )}
          {pending && !partial && <p role="status">Nova is thinking...</p>}
          {partial && (
            <Line time={arrival} live>
              {partial}
            </Line>
          )}
        </div>
        {away && (
          <button className="latest" onClick={() => latest(!paused)}>
            <ArrowDown />
            Latest
          </button>
        )}
      </div>
      {notice}
      <form
        className="compose"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          rows={1}
          maxLength={6000}
          ref={field}
          aria-label="Your response"
          placeholder="Type your response…"
          value={answer}
          readOnly={locked}
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <IconControl label="Send response" type="submit" disabled={locked || !answer.trim()}>
          <PixelIcon name="send" />
        </IconControl>
      </form>
    </section>
  );
}
