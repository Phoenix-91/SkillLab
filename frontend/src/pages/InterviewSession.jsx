import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Mic, Square, Send, Volume2 } from 'lucide-react';
import { useApi, useResource, useDraft } from '../services/api';
import { useVoice } from '../hooks/useVoice';
import { Bar, Panel, Field, Resource, Button, Failure, Confirm, Nova } from '../components/UI';
import { QUESTION_COUNT } from '../utils/constants';
function Turn({ session, update, reload, handsFree, toggle }) {
  const api = useApi(),
    go = useNavigate();
  const { qaHistory, jobRole, _id } = session;
  const count = qaHistory.length;
  const question = qaHistory.at(-1).question;
  const [answer, set] = useDraft(_id + ':' + count);
  const [voice] = useDraft('voice', false);
  const [error, fail] = useState(''),
    [busy, status] = useState(''),
    [partial, show] = useState(''),
    [confirm, ask] = useState(false);
  const audio = useVoice(
    question,
    voice || handsFree,
    (text) => {
      const transcript = (answer + ' ' + text).trim();
      set(transcript);
      if (handsFree && transcript) send(false, transcript);
    },
    handsFree,
  );
  const recording = audio.state === 'Recording';
  const locked =
    busy ||
    recording ||
    audio.state === 'Transcribing…' ||
    audio.state === 'Requesting microphone…';
  async function send(end, spoken) {
    if (locked && !spoken) return;
    const submitted = spoken || answer.trim();
    ask(false);
    audio.stop();
    fail('');
    status(end ? 'Finishing…' : 'Nova is thinking…');
    const start = performance.now();
    let first = true;
    try {
      const r = await api(
        '/interviews/' + (end ? 'end' : 'message'),
        { sessionId: _id, userAnswer: submitted, questionNumber: count },
        {
          show: end
            ? undefined
            : (text) => {
                show(text);
                if (first) {
                  first = false;
                  requestAnimationFrame(() =>
                    performance.measure('Nexus first response frame', { start }),
                  );
                }
              },
        },
      );
      set('');
      if (end || r.shouldEnd) {
        go('/report/' + _id, { replace: true });
        return;
      }
      update({
        ...session,
        qaHistory: [
          ...qaHistory.slice(0, -1),
          { question, answer: submitted },
          { question: r.question },
        ],
      });
    } catch (e) {
      fail(e.message);
      show('');
      status('');
    }
  }
  return (
    <div className="interview">
      <div className="spread">
        <small>{jobRole}</small>
        <button
          disabled={!!locked || count === 1}
          title={count === 1 ? 'Submit at least one answer' : 'Finish and get feedback'}
          onClick={() => {
            audio.stop();
            ask(true);
          }}
        >
          End interview
        </button>
      </div>
      <Bar label="Question" value={count} max={QUESTION_COUNT} />
      <label className="row mode">
        <input
          type="checkbox"
          disabled={!!busy || (!handsFree && !!answer)}
          checked={handsFree}
          onChange={(e) => {
            audio.stop();
            toggle(e.target.checked);
            if (e.target.checked && voice) audio.play();
          }}
        />
        Hands-free · record after playback and submit after 4 seconds of silence
      </label>
      <Panel>
        <div className="spread">
          <div className="row">
            <Nova size={54} />
            <strong>Nova</strong>
          </div>
          <Button secondary disabled={!!locked} onClick={audio.state ? audio.stop : audio.play}>
            <Volume2 />
            {audio.state ? 'Stop audio' : 'Listen'}
          </Button>
        </div>
        <h1>{partial || question}</h1>
        <p role="status">
          {partial
            ? 'Nova is responding…'
            : busy || audio.state || 'Type your answer or use the microphone.'}
        </p>
        <Field
          label="Your answer"
          as="textarea"
          rows={6}
          value={answer}
          disabled={!!locked || (handsFree && !!audio.state)}
          maxLength={6000}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && answer.trim()) send(false);
          }}
        />
        <Failure error={error} retry={reload} />
        <Failure error={audio.error} />
        <div className="spread">
          <Button secondary disabled={!!locked && !recording} onClick={audio.record}>
            {recording ? (
              <>
                <Square />
                Stop recording
              </>
            ) : (
              <>
                <Mic />
                Record
              </>
            )}
          </Button>
          <Button disabled={!!locked || !answer.trim()} onClick={() => send(false)}>
            Submit answer
            <Send />
          </Button>
        </div>
      </Panel>
      {count > 1 && (
        <details>
          <summary>Previous answers</summary>
          {qaHistory.slice(0, -1).map((q, i) => (
            <div key={i}>
              <b>{q.question}</b>
              <p>{q.answer}</p>
            </div>
          ))}
        </details>
      )}
      {confirm && (
        <Confirm
          title="Finish this interview?"
          action="Get feedback"
          confirm={() => send(true)}
          close={() => ask(false)}
        >
          Only submitted answers will be scored. Your current draft will be discarded.
        </Confirm>
      )}
    </div>
  );
}
function Session({ data, reload }) {
  const [session, update] = useState(data);
  const [handsFree, toggle] = useState(false);
  return session.status === 'completed' ? (
    <Navigate replace to={'/report/' + session._id} />
  ) : (
    <Turn
      handsFree={handsFree}
      toggle={toggle}
      key={session.qaHistory.length}
      session={session}
      update={update}
      reload={reload}
    />
  );
}
export default function Interview() {
  const { sessionId } = useParams();
  const state = useResource('/interviews/' + sessionId);
  return (
    <Resource state={state}>{(data) => <Session data={data} reload={state.retry} />}</Resource>
  );
}
