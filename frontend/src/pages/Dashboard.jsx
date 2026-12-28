import { PixelIcon } from '../components/PixelIcon';
import { Scene } from '../components/PixelAvatar';
import { historyAction, badges } from '../utils/pixel';
import { QUESTION_COUNT } from '../utils/constants';
import { useUser } from '@clerk/react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, ChevronRight } from 'lucide-react';
import { useResource } from '../services/api';
import { Button, Title, Resource, Bar, Panel, Empty } from '../components/UI';
const date = (s) => new Date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
export const human = (s) => s.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
function Overview({ sessions }) {
  const active = sessions.find((s) => s.status === 'active');
  const review = sessions.find((s) => s.status === 'completed' && s.answeredCount !== 0);
  const scores = sessions.filter((s) => Number.isFinite(s.report?.overallScore));
  const latest = scores[0]?.report;
  const skills = Object.entries(latest?.categoryScores || {}).filter(
    ([, n]) => typeof n === 'number',
  );
  const lowest = [...skills].sort((a, b) => a[1] - b[1])[0];
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i - 6);
    return d;
  });
  return (
    <>
      <div className="banner">
        <div>
          <small>{active ? 'Continue practice' : 'Interview practice'}</small>
          <h2>{active?.jobRole || 'Ready for a mock interview?'}</h2>
          {active && Number.isInteger(active.answeredCount) && (
            <p>
              {active.answeredCount} of {QUESTION_COUNT} questions answered
            </p>
          )}
          <Button to={active ? '/interview/' + active._id : '/interview/setup'}>
            {active ? 'Resume interview' : 'Start interview'}
            <ArrowRight />
          </Button>
        </div>
        <Scene name="lighthouse" />
      </div>
      <div className="grid dashboard-grid">
        <div className="dashboard-column">
          <Panel title="Interview history">
            {sessions.length ? (
              sessions.map((s) => (
                <Link
                  key={s._id}
                  className="line"
                  to={historyAction(s).to}
                  state={historyAction(s).state}
                >
                  <div>
                    <strong>{s.jobRole}</strong>
                    <p>
                      {date(s.createdAt)} · {s.experienceLevel}
                      {s.reportStatus === 'pending' && ' / Preparing feedback'}
                      {s.status === 'completed' && s.reportStatus === 'missing' && ' / No answers'}
                      {Number.isFinite(s.report?.overallScore) &&
                        ' / ' + s.report.overallScore + '/100'}
                    </p>
                  </div>
                  <span>{historyAction(s).label}</span>
                  <ChevronRight />
                </Link>
              ))
            ) : (
              <Empty>Your first session will appear here.</Empty>
            )}
          </Panel>
          <Panel title="Daily activity">
            <div className="days">
              {days.map((d) => {
                const n = sessions.filter(
                  (s) => new Date(s.createdAt).toDateString() === d.toDateString(),
                ).length;
                return (
                  <div
                    key={d.toISOString()}
                    role="img"
                    aria-label={d.toLocaleDateString() + ', sessions started: ' + n}
                  >
                    <b className={n ? 'on' : ''}>{n}</b>
                    {d.toLocaleDateString(undefined, { weekday: 'short' })}
                  </div>
                );
              })}
            </div>
            <p>Starts among your last 10 sessions · last seven days</p>
          </Panel>
        </div>
        <div className="dashboard-column">
          <Panel title="Performance">
            {latest ? (
              <>
                <small>Latest report · {scores[0].jobRole}</small>
                <h2>{latest.overallScore}/100</h2>
                {skills.map(([name, value]) => (
                  <Bar key={name} label={human(name)} value={value} />
                ))}
                {scores.length > 1 && (
                  <div className="trend">
                    {scores
                      .slice()
                      .reverse()
                      .map((s) => (
                        <div
                          key={s._id}
                          title={date(s.createdAt)}
                          style={{ height: Math.max(4, s.report.overallScore) + '%' }}
                        >
                          {s.report.overallScore}
                        </div>
                      ))}
                  </div>
                )}
              </>
            ) : (
              <Empty mascot="sleepy">
                {review ? (
                  <>
                    <p>
                      {review.reportStatus === 'pending'
                        ? 'Nova is preparing your feedback.'
                        : review.reportStatus === 'failed'
                          ? 'Feedback could not be generated. Your answers are safe.'
                          : 'Your answers are ready for review.'}
                    </p>
                    <Link to={'/report/' + review._id}>
                      {review.reportStatus === 'failed' ? 'Retry feedback' : 'View feedback'}
                    </Link>
                  </>
                ) : (
                  <>
                    <p>Submit an answer and finish an interview to see your skill breakdown.</p>
                    <Link to={active ? '/interview/' + active._id : '/resumes'}>
                      {active ? 'Continue practice' : 'Review your résumés'}
                    </Link>
                  </>
                )}
              </Empty>
            )}
            {latest && (
              <p>
                {lowest
                  ? 'Practice next: ' +
                    human(lowest[0]) +
                    '. Try another session for ' +
                    scores[0].jobRole +
                    '.'
                  : 'Start by introducing yourself and describing one project you’re proud of.'}
              </p>
            )}
          </Panel>
          <Panel title="Achievements">
            {badges(sessions).map(([icon, name, earned]) => (
              <div key={name} className={'line badge ' + (earned ? 'earned' : 'locked')}>
                <PixelIcon name={icon} />
                {name}
                <span>{earned ? 'Earned' : 'Locked'}</span>
              </div>
            ))}
          </Panel>
        </div>
      </div>
      <p>Activity and progress reflect your 10 most recent sessions.</p>
    </>
  );
}
export default function Dashboard() {
  const { user } = useUser();
  const state = useResource('/interviews/history?summary=1');
  return (
    <>
      <div className="spread">
        <Title
          mascot="wave"
          tag="Practice hub"
          title={'Welcome' + (user?.firstName ? ', ' + user.firstName : '') + '!'}
        />
        {state.data?.some((s) => s.status === 'active') && (
          <Button secondary to="/interview/setup">
            <Plus />
            New interview
          </Button>
        )}
      </div>
      <Resource state={state}>{(rows) => <Overview sessions={rows} />}</Resource>
    </>
  );
}
