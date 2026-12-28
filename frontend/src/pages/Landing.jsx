import { MotionToggle, Scene } from '../components/PixelAvatar';
import { previews } from '../utils/pixel';
import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';

import { ArrowRight, Play, ArrowUpRight, ChevronDown } from 'lucide-react';
import { Brand, Button, Tabs } from '../components/UI';
const start = '/sign-up?redirect_url=/interview/setup';
function Preview() {
  const [step, set] = useState(0);
  const tabs = useRef(null);
  return (
    <div className="preview panel">
      <small>Interactive preview</small>
      <Tabs labels={previews} id="preview" current={step} select={set} tabRef={tabs} />
      <div id="preview-panel" role="tabpanel" aria-labelledby={'preview-' + step} tabIndex={0}>
        <div hidden={step !== 0} className="sample">
          <label>
            Role
            <select>
              <option>Frontend Developer</option>
              <option>Backend Developer</option>
            </select>
          </label>
          <label>
            Sample résumé
            <select>
              <option>Projects.pdf</option>
              <option>Experience.pdf</option>
            </select>
          </label>
        </div>
        {step === 1 && (
          <>
            <strong>Nova asks</strong>
            <p>
              Tell me about a project where you had to choose between speed and quality. How did you
              decide?
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <strong>Make your impact specific</strong>
            <p>
              Instead of “I made the site faster,” try “I deferred offscreen images and measured how
              much sooner the page became usable.”
            </p>
          </>
        )}
      </div>
      {step === 2 ? (
        <Button to={start}>
          Start practicing <ArrowRight />
        </Button>
      ) : (
        <Button
          secondary
          onClick={() => {
            set(step + 1);
            tabs.current.children[step + 1].focus();
          }}
        >
          Next step <ArrowRight />
        </Button>
      )}
    </div>
  );
}
export default function Landing() {
  const prepare = () => import('../App');
  const [menu, toggle] = useState(false);
  const links = useRef(null);
  const trigger = useRef(null);
  return (
    <div className="landing">
      <header
        className="top"
        onKeyDown={(e) => {
          if (menu && e.key === 'Escape') {
            toggle(false);
            trigger.current.focus();
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
        }}
      >
        <Brand />
        <nav
          id="landing-nav"
          ref={links}
          className={menu ? 'open' : ''}
          onClick={() => toggle(false)}
        >
          <a href="#demo">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="row">
          <MotionToggle />
          <Link className="login" to="/sign-in">
            Sign in
          </Link>
          <Button to={start} onPointerEnter={prepare} onFocus={prepare}>
            Get started
            <ArrowUpRight />
          </Button>
          <button
            className="menu"
            ref={trigger}
            aria-controls="landing-nav"
            aria-expanded={menu}
            aria-label="Navigation"
            onClick={() => {
              toggle(!menu);
              if (!menu) requestAnimationFrame(() => links.current?.firstElementChild?.focus());
            }}
          >
            <ChevronDown />
          </button>
        </div>
      </header>
      <main>
        <section className="hero">
          <Scene name="valley" className="valley" priority />
          <div className="copy">
            <h1>
              Level up your
              <br />
              <em>interview skills.</em>
            </h1>
            <p>
              Practice real interview questions tailored to your résumé.
              <br className="wide" /> Get personal feedback and walk in with confidence.
            </p>
            <div className="row">
              <Button to={start} onPointerEnter={prepare} onFocus={prepare}>
                Start practicing <ArrowRight />
              </Button>
              <a href="#demo" className="btn secondary">
                <Play />
                See how it works
              </a>
            </div>
          </div>
        </section>
        <section id="demo" className="wrap">
          <div>
            <small>01 / How it works</small>
            <h2>
              Meet Nova, your
              <br /> AI interviewer.
            </h2>
            <p>
              Choose a role and a résumé. Answer Nova by voice or text, review your feedback and
              retry the questions you want to improve.
            </p>
            <Button to={start}>
              Start a mock interview <ArrowRight />
            </Button>
          </div>
          <Preview />
          <Scene
            name="workflow"
            defer
            className="workflow"
            alt="Résumé: choose your experience. Practice: answer Nova. Feedback: review your answers. Retry: practice again."
          />
        </section>
        <section id="faq" className="wrap">
          <small>02 / FAQ</small>
          <h2>Before you begin</h2>
          {[
            [
              'Do I need a microphone?',
              'No. You can type every answer, or switch to voice when you like.',
            ],
            [
              'What should I upload?',
              'Choose a text-based PDF résumé up to 5 MB. You can reuse it for future interviews.',
            ],
            [
              'Can I take a break?',
              'Yes. Your submitted answers are saved. Return to an active interview from the dashboard.',
            ],
            [
              'How does feedback work?',
              'After you finish, Nova reviews your answers against your role and experience level. AI feedback is practice guidance and can make mistakes.',
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
        <Scene name="waterfall" className="waterfall" defer />
      </main>
      <footer className="top">
        <Brand />
        <a href="#demo">How it works</a>
        <Link to="/dashboard">Dashboard ↗</Link>
      </footer>
    </div>
  );
}
