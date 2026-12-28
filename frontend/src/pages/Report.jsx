import { Scene, Celebration } from '../components/PixelAvatar';
import { useParams, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useResource } from '../services/api';
import { Resource, Panel, Bar, Button, Title, Tabs } from '../components/UI';
function List({ items }) {
  return (
    <ul>
      {items?.map((s, i) => (
        <li key={i}>{s}</li>
      ))}
    </ul>
  );
}
export default function Report() {
  const { sessionId } = useParams();
  const location = useLocation();
  const empty = location.state?.empty;
  const celebration = <Celebration name="victory" event={location.state?.completed && sessionId} />;
  const state = useResource(empty ? null : '/report/' + sessionId);
  const history = useResource('/interviews/history?summary=1');
  const index = history.data?.findIndex((s) => s._id === sessionId) ?? -1;
  const previous =
    index < 0
      ? null
      : history.data
          .slice(index + 1)
          .find(
            (s) =>
              s.report &&
              s.jobRole === history.data[index].jobRole &&
              s.experienceLevel === history.data[index].experienceLevel,
          )?.report;
  const [tab, set] = useState(0);
  if (empty)
    return (
      <Panel>
        {celebration}
        <Title mascot="idle" title="Interview ended" tag="Session complete" />
        <p>No answers were submitted for feedback.</p>
        <Button to="/dashboard">Back to dashboard</Button>
      </Panel>
    );
  return (
    <>
      {celebration}
      <div className="banner report-hero">
        <div>
          <Title
            title="Interview feedback"
            tag={history.data?.[index]?.jobRole || 'Session complete'}
          />
          <Button to="/interview/setup">Practice again</Button>
        </div>
        <Scene name="observatory" />
      </div>
      <Resource state={state}>
        {(r) =>
          !Number.isFinite(r?.overallScore) ? (
            <Panel>
              <p>Feedback is not available yet.</p>
              <Button onClick={state.retry}>Retry</Button>
            </Panel>
          ) : (
            <>
              <Tabs labels={['Overview', 'Questions', 'Action plan']} select={set} current={tab} />
              <div
                id="report-panel"
                role="tabpanel"
                aria-labelledby={'report-' + tab}
                tabIndex={0}
                className="pop"
              >
                {tab === 0 ? (
                  <div className="grid">
                    <Panel title={'Overall · ' + r.overallScore + '/100'}>
                      {previous && (
                        <p>Previous score for this role and level: {previous.overallScore}/100</p>
                      )}
                      {Object.entries(r.categoryScores || {})
                        .filter(([, value]) => Number.isFinite(value))
                        .map(([label, value]) => (
                          <Bar key={label} label={label.replace(/([A-Z])/g, ' $1')} value={value} />
                        ))}
                    </Panel>
                    <Panel title="Strengths">
                      {!r.strengths?.length && <p>No strengths recorded.</p>}
                      <List items={r.strengths} />
                      <h2>Focus areas</h2>
                      {!r.weaknesses?.length && <p>No focus areas recorded.</p>}
                      {r.weaknesses?.map((w, i) => (
                        <div key={i}>
                          <strong>{w.area}</strong>
                          <p>
                            {w.description} {w.tip}
                          </p>
                        </div>
                      ))}
                    </Panel>
                  </div>
                ) : tab === 1 ? (
                  <Panel>
                    {!r.questionAnalysis?.length && <p>No question breakdown available.</p>}
                    {r.questionAnalysis?.map((q, i) => (
                      <details key={i}>
                        <summary>
                          {i + 1}. {q.question}{' '}
                          {Number.isFinite(q.score) && ' / ' + q.score + '/10'}
                        </summary>
                        <p>{q.answer}</p>
                        <strong>What worked</strong>
                        <List items={q.strengths} />
                        <strong>What to improve</strong>
                        <List items={q.improvements} />
                        {q.betterAnswer && (
                          <>
                            <strong>Example answer</strong>
                            <p>{q.betterAnswer}</p>
                          </>
                        )}
                      </details>
                    ))}
                  </Panel>
                ) : (
                  <div className="grid">
                    {!Object.keys(r.actionPlan || {}).length && <p>No action plan available.</p>}
                    {Object.entries(r.actionPlan || {}).map(([week, items]) => (
                      <Panel key={week} title={week.replace('week', 'Week ')}>
                        <List items={items} />
                      </Panel>
                    ))}
                  </div>
                )}
              </div>
            </>
          )
        }
      </Resource>
    </>
  );
}
