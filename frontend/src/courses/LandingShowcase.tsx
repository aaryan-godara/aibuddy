import fibre from '../assets/ridgeline-fibre.jpg';
import rings from '../assets/ridgeline-rings.jpg';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useScrollSteps } from './useScrollSteps';
import { LaptopCollaboration } from './LaptopCollaboration';
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Video, Sparkles, MessagesSquare, Clapperboard } from 'lucide-react';
import heroArt from '../assets/ridgeline-summit.jpg';
import studyArt from '../assets/ridgeline-study.jpg';
import trailArt from '../assets/ridgeline-trail.jpg';

export function ImpactHero({ children }: { children: ReactNode }) {
  return <LaptopCollaboration image={heroArt} following={children}>
    <div className="landing-shell landing-hero-content">
      <p className="landing-kicker">AI &amp; coding / School and college</p>
      <h1 id="landing-title">Find your path in AI.</h1>
      <a className="landing-button" href="/courses">Explore courses <ArrowRight size={19} aria-hidden="true" /></a>
    </div>
  </LaptopCollaboration>;
}

const tour = [
  [Video, 'Live classes', 'Join a scheduled class.', 'Open Live lectures in your course to see the time and join when the session opens.', studyArt],
  [Clapperboard, 'Class recording', 'Replay a published recording.', 'Return to Live lecture videos and revisit a lesson after your teacher publishes it.', heroArt],
  [Sparkles, 'AI study assistant', 'Ask AI Buddy.', 'Ask a general question or choose a course to get help with its lessons.', rings],
  [MessagesSquare, 'Course community', 'Start a conversation.', 'Use Discussions for questions the class can learn from, or Messages for private help from a teacher.', fibre],
  [BookOpen, 'Progress', 'Review your progress.', 'Check attendance, see released assessment results and download certificates when issued.', trailArt],
] as const;

function FeatureTour() {
  const { selected, panel } = useScrollSteps(tour.length);

  return <section className="ridgeline-learning" id="how-it-works" aria-labelledby="landing-progress-title">
    <div className="landing-shell tour">
      <div className="tour-track">
        <div className="tour-panel" ref={panel}>
          <p className="landing-kicker">Student workspace</p>
          <h2 id="landing-progress-title">Join live or <em>catch up later.</em></h2>
          <div className="tour-slides" aria-live="polite">
            {tour.map(([Icon, name, title, text, art], index) => <div className="tour-selection"
              key={name} aria-hidden={selected !== index}>
              <div className="tour-stage" aria-hidden="true">
                <img src={art} alt="" fetchPriority="low" />
                <strong><Icon /><span><small>0{index + 1} / 0{tour.length}</small>{name}</span></strong>
                <div className="tour-indicators">
                  {tour.map(([, label], step) => <span key={label} data-active={step === index} />)}
                </div>
              </div>
              <article>
                <span className="page-eyebrow">0{index + 1} / {name}</span>
                <h3><Icon aria-hidden="true" /> {title}</h3>
                <p>{text}</p>
              </article>
            </div>)}
          </div>
        </div>
      </div>
    </div>
  </section>;
}

const metrics = [
  { label: 'Lessons', values: [15, 35, 50, 75, 90], description: 'Share of lessons completed' },
  { label: 'Attendance', values: [50, 75, 50, 75, 100], description: 'Share of marked sessions attended each week' },
  { label: 'Quizzes', values: [35, 55, 50, 70, 85], description: 'Example weekly quiz scores' },
];

function WeeklyPlot({ metric, visible }: { metric: typeof metrics[number]; visible: boolean }) {
  const [position, setPosition] = useState(0);
  const last = metric.values.length - 1;

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    function start() {
      cancelAnimationFrame(frame);
      if (reduced.matches) {
        setPosition(last);
        return;
      }
      if (!visible) return;
      const startTime = performance.now();
      function tick(now: number) {
        const week = Math.min(last, Math.max(0, (now - startTime - 120) / 320));
        setPosition(week);
        if (week < last) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    start();
    reduced.addEventListener('change', start);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener('change', start);
    };
  }, [last, visible]);

  const week = Math.floor(position);
  const from = metric.values[week];
  const to = metric.values[week + 1] ?? from;
  const value = from + (to - from) * (position - week);
  const point = (index: number, percent: number) => [32 + index * 134, 174 - percent * 1.4];
  const points = metric.values.slice(0, week + 1).map((percent, index) => point(index, percent));
  const [x, y] = point(position, value);
  const line = [...points, [x, y]].map(pair => pair.join(',')).join(' ');

  return <div className="ridgeline-plot-layout">
    <div className="ridgeline-week" aria-hidden="true">
      <strong>{Math.round(value)}%</strong><span>Week {week + 1} of {last + 1}</span>
    </div>
    <div className="ridgeline-plot">
      <svg viewBox="0 0 600 190" aria-hidden="true">
        <defs><linearGradient id="ridgeline-area" x2="0" y2="1"><stop stopColor="#960327" /><stop offset="1" stopColor="#960327" stopOpacity="0" /></linearGradient></defs>
        {[34, 104, 174].map(row => <line key={row} x1="32" x2="568" y1={row} y2={row} />)}
        <polygon points={`32,174 ${line} ${x},174`} fill="url(#ridgeline-area)" />
        <polyline points={line} />
        {points.map(([px, py], index) => <g key={px} transform={`translate(${px},${py})`}>
          <circle r="5" /><text y="-13">{metric.values[index]}%</text>
        </g>)}
        <circle className="plot-head" cx={x} cy={y} r="5" />
      </svg>
      <ol className="ridgeline-weeks" aria-label={metric.description}>{metric.values.map((percent, index) =>
        <li key={index} aria-current={week === index ? 'step' : undefined}>
          Week {index + 1}<span className="visually-hidden">: {percent}%</span>
        </li>)}</ol>
    </div>
  </div>;
}

export function LearningProgress() {
  const { selected, select, panel, visible } = useScrollSteps(metrics.length);
  const metric = metrics[selected];
  return <>
    <FeatureTour />
    <section className="ridgeline-progress-band">
      <div className="chart-panel" ref={panel}>
        <figure className="landing-shell landing-chart" aria-labelledby="landing-chart-title">
          <figcaption>
            <span>My progress / Illustrative dashboard</span>
            <h3 id="landing-chart-title">Five weeks of learning</h3>
            <p>Illustrative data, not actual student results.</p>
          </figcaption>
          <div className="landing-chart-controls" role="group" aria-label="Progress metric">
            {metrics.map(({ label }, index) => <button key={label} type="button" aria-pressed={selected === index}
              onClick={() => select(index)}>{label}</button>)}
          </div>
          <p className="landing-chart-caption" aria-live="polite">{metric.description} (%)</p>
          <WeeklyPlot key={metric.label} metric={metric} visible={visible} />
          <div className="chart-next" aria-hidden="true">
            <ArrowDown size={16} /> Scroll to {metrics[selected + 1]?.label ?? 'FAQs'}
          </div>
        </figure>
      </div>
    </section>
  </>;
}

const questions = [
  { title: 'Where should I start if I’m new to AI?', answer: 'Start with Discover. You can make a comic, write a prompt or build a revision quiz before moving on to apps and intelligent systems.' },
  { title: 'How do the three school levels differ?', answer: 'Discover focuses on creative work and study skills. Create connects tools into working applications. Lead introduces agents, forecasting and intelligent systems. Choose by the kind of project you want to try.' },
  { title: 'How do I choose a college pathway?', answer: 'Choose Forward Deployed Engineering for customer-facing projects, Generative AI for document and model work, Agentic AI for tool-using systems or GTM Engineering for business data and automation.' },
  { title: 'Where do I access my classes?', answer: <><a href="/login">Sign in to the AI Buddy LMS</a> to view the courses, lectures and materials available to your account.</> },
  { title: 'Where can I confirm dates, fees and availability?', answer: <>Check the <a href="/courses">current course information</a> on the AI Buddy LMS before enrolling. The outlines here describe topics and example projects.</> },
];

export function LandingHelp() {
  return <section id="faq" className="landing-faq" aria-labelledby="landing-faq-title">
      <div className="landing-faq-grid">
        <header className="landing-faq-intro">
          <p className="landing-faq-label">Student FAQs</p>
          <h2 id="landing-faq-title">Before<br />you <em>begin.</em></h2>
          <p>Find your starting point and learn how to access your classes.</p>
          <a className="landing-faq-back" href="#abx-tracks">Back to the tracks <ArrowUp size={16} aria-hidden="true" /></a>
        </header>
        <div className="landing-faq-list">
          {questions.map(({ title, answer }, index) => <details key={title} name="student-faq" open={index === 0}>
            <summary>
              <span className="landing-faq-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <span>{title}</span>
              <span className="landing-faq-plus" aria-hidden="true">+</span>
            </summary>
            <p>{answer}</p>
          </details>)}
        </div>
      </div>
  </section>;
}

export function FinalCallToAction() {
  return <section className="ridgeline-final" aria-labelledby="landing-final-title">
    <div className="ridgeline-final-inner">
      <p className="ridgeline-final-label">Ready when you are</p>
      <h2 id="landing-final-title">Learn AI.<br /><span>Create</span> <em>Impact.</em></h2>
      <p className="ridgeline-final-description">Pick your track, choose your level, and open the LMS to access your classes, recordings and course materials.</p>
      <div className="ridgeline-final-actions">
        <a className="landing-button" href="/login">Open AI Buddy LMS <ArrowUpRight size={16} aria-hidden="true" /></a>
        <a className="landing-button ridgeline-final-outline" href="#abx-tracks">Pick your track <ArrowRight size={16} aria-hidden="true" /></a>
      </div>
    </div>
  </section>;
}
