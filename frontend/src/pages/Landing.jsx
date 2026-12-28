import { useState } from 'react';
import { Link } from 'react-router-dom';

import { ArrowRight, Play, ArrowUpRight, ChevronDown } from 'lucide-react';
import { Brand, Nova, Button, Tabs } from '../components/UI';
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
const features = [
  [
    'Mock interviews',
    'Practice a 15-question interview at your experience level. Pick up where you left off.',
    '/interview/setup',
  ],
  [
    'Résumé checker',
    'See which skills and keywords your résumé covers for a specific role. Download a PDF report.',
    '/tools/ats-checker',
  ],
  [
    'Email assistant',
    'Draft a follow-up after your interview. Edit the wording and confirm before sending.',
    '/tools/email-automation',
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
          <a href="#features">Features</a>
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
            <source media="(max-width: 800px)" srcSet="/valley-small.webp" />
            <img
              fetchpriority="high"
              className="valley"
              src="/valley.webp"
              width="1983"
              height="793"
              alt="Nova overlooks a luminous city in a moonlit valley"
            />
          </picture>
          <div className="stars" aria-hidden="true">
            {Array.from({ length: 42 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 100) + '%',
                  top: ((i * 29) % 95) + '%',
                  animationDelay: -i * 0.37 + 's',
                }}
              />
            ))}
          </div>
          <div className="cloud" />
          <div className="cloud right" />
          <div className="copy">
            <small>
              <span className="dot" /> AI interview coach
            </small>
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
          </div>
          <div className="preview">
            <small>Interactive preview</small>
            <div className="row">
              <Nova size={60} />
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
        <section id="features" className="wrap">
          <small>02 / Practice tools</small>
          <h2>From application to follow-up.</h2>
          <div className="tools">
            {features.map(([name, text, path], i) => (
              <Link key={name} to={path}>
                <img width="64" height="64" src={'/item' + i + '.svg'} alt="" />
                <h3>
                  {name} <ArrowUpRight />
                </h3>
                <p>{text}</p>
              </Link>
            ))}
          </div>
        </section>
        <section id="faq" className="wrap">
          <small>03 / FAQ</small>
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
