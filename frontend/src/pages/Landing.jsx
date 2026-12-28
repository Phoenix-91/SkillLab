import { PixelAvatar } from '../components/PixelAvatar';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { ArrowRight, Play, ArrowUpRight, ChevronDown } from 'lucide-react';
import { Brand, Button, Tabs } from '../components/UI';
const steps = [
  [
    'Set your role',
    'Choose a résumé and a role. Nova uses your skills and projects to prepare your interview.',
    'Technical interview',
    'Which project would you like to discuss?',
  ],
  [
    'Practice aloud',
    'Answer by voice or text. Nova asks follow-up questions based on what you say.',
    'Follow-up question',
    'How did you decide what to build first?',
  ],
  [
    'Review feedback',
    'See question-by-question suggestions and a four-week practice plan.',
    'Practice tip',
    'Explain the trade-off you made and how you measured the outcome.',
  ],
];
export default function Landing() {
  const prepare = () => import('../App');
  const [step, set] = useState(0);
  const [menu, toggle] = useState(false);
  const [, detail, tag, prompt] = steps[step];
  return (
    <div className="landing">
      <header className="top">
        <Brand />
        <nav className={menu ? 'open' : ''} onClick={() => toggle(false)}>
          <a href="#demo">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="row">
          <Link className="login" to="/sign-in">
            Log in
          </Link>
          <Button to="/sign-up" onPointerEnter={prepare} onFocus={prepare}>
            Get started
            <ArrowUpRight />
          </Button>
          <button
            className="menu"
            aria-expanded={menu}
            aria-label="Navigation"
            onClick={() => toggle(!menu)}
          >
            <ChevronDown />
          </button>
        </div>
      </header>
      <main>
        <section className="hero">
          <picture>
            <source media="(prefers-reduced-motion: reduce)" srcSet="/nova.svg" />
            <img fetchpriority="high" className="valley" src="/valley.gif"
              width="640" height="360" alt="" />
          </picture>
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
              <Button
                to="/sign-up?redirect_url=/interview/setup"
                onPointerEnter={prepare}
                onFocus={prepare}
              >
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
            <Tabs labels={steps.map((s) => s[0])} current={step} select={set} />
            <p>{detail}</p>
            <Button to="/interview/setup">
              Start a mock interview <ArrowRight />
            </Button>
          </div>
          <div className="preview">
            <small>Interactive preview</small>
            <div className="row">
              <PixelAvatar state={['wave', 'listening', 'thinking'][step]} size={76} />
              <strong>Nova</strong>
            </div>
            <div key={step} className="pop">
              <b>{tag}</b>
              <p>{prompt}</p>
            </div>
            <button onClick={() => set((step + 1) % 3)}>
              {step === 2 ? 'Restart' : 'Next step'} <ArrowRight />
            </button>
          </div>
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
      </main>
      <footer className="top">
        <Brand />
        <a href="#demo">How it works</a>
        <Link to="/dashboard">Dashboard ↗</Link>
      </footer>
    </div>
  );
}
