import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ChevronDown, ChevronUp, Send, MessagesSquare } from 'lucide-react';
import { IconControl } from './RoomMedia';
import { QUESTION_COUNT } from '../utils/constants';

function Line({ candidate, time, children, live }) {
  const stamp = time && new Date(time);
  return (
    <div className={'turn ' + (candidate ? 'human' : 'machine')}>
      <div>
        <b>{candidate ? 'You' : 'AI Interviewer'}</b>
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
  const box = useRef(null),
    following = useRef(true),
    field = useRef(null);
  const [away, setAway] = useState(false);
  const [arrival, setArrival] = useState(null);
  const latest = () => {
    const el = box.current;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
    following.current = true;
    setAway(false);
  };
  useEffect(() => {
    if (!partial && !caption) setArrival(null);
    else setArrival((t) => t || new Date());
    if (following.current) {
      const el = box.current;
      if (partial || caption) el.scrollTop = el.scrollHeight;
      else latest();
    }
  }, [history, pending, partial, caption, collapsed, notice]);
  useEffect(() => {
    const input = field.current;
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 112) + 'px';
  }, [answer, collapsed]);
  return (
    <section className="transcript">
      <header>
        <h1>
          <MessagesSquare />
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
          onScroll={(e) => {
            const el = e.currentTarget;
            following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 45;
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
          {partial && (
            <Line time={arrival} live>
              {partial}
            </Line>
          )}
        </div>
        {away && (
          <button className="latest" onClick={latest}>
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
          <Send />
        </IconControl>
      </form>
    </section>
  );
}
