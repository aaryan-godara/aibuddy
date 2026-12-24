import { useState } from 'react';
import { ArrowDown, ArrowRight, BookOpen, CalendarCheck, CircleHelp, Clapperboard, GraduationCap, MessageCircle, Plus } from 'lucide-react';
import aiBuddy from '../assets/ai-buddy-logo-transparent.png';
import iic from '../assets/iic-logo-reference.jpg';
import iit from '../assets/iitkgp-crest.png';
import heroArt from '../assets/ridgeline-hero.jpg';
import studyArt from '../assets/ridgeline-study.jpg';
import trailArt from '../assets/ridgeline-trail.jpg';
import { brandTaglineFinish, brandTaglineLead } from '../branding';

export function ImpactHero() {
  return <section className="landing-hero" aria-labelledby="landing-title">
    <img className="ridgeline-hero-image" src={heroArt} alt="" fetchPriority="high" width="1688" height="768" />
    <div className="landing-shell landing-hero-content">
      <p className="landing-kicker">AI &amp; coding / School and college</p>
      <h1 id="landing-title">{brandTaglineLead}{' '}<span>{brandTaglineFinish}</span></h1>
      <p className="landing-hero-description">Learn live, return to recordings and track your progress as you go.</p>
      <a className="landing-button" href="/courses">Explore courses <ArrowRight size={19} aria-hidden="true" /></a>
    </div>
    <div className="ridgeline-hero-strip"><div className="landing-shell">
      <p><GraduationCap size={21} aria-hidden="true" /> <strong>Four learning levels</strong><span>Ages 6 to 18+</span></p>
      <a href="#learning-paths">Find your level <ArrowDown size={20} aria-hidden="true" /></a>
    </div></div>
  </section>;
}

export function Collaboration() {
  return <section className="landing-shell landing-partner" id="collaboration" aria-labelledby="landing-partner-title" data-reveal>
    <div>
      <p className="landing-kicker">Featured collaboration</p>
      <h2 id="landing-partner-title">AI Buddy × IIC, IIT Kharagpur</h2>
      <p>In collaboration with the Innovation &amp; Incubation Cell, IIT Kharagpur.</p>
    </div>
    <div className="landing-partner-lockup">
      <span className="landing-partner-brand"><img src={aiBuddy} alt="" width="150" height="50" /></span>
      <span className="landing-partner-connection" aria-hidden="true"><Plus size={19} /></span>
      <span className="landing-partner-brand landing-partner-iic"><img src={iic} alt="Innovation and Incubation Cell" width="72" height="72" /></span>
      <span className="landing-partner-crest"><img src={iit} alt="IIT Kharagpur crest" width="43" height="48" /></span>
    </div>
  </section>;
}

const metrics = [
  { label: 'Lessons', values: [15, 35, 50, 75, 90], description: 'Share of lessons completed' },
  { label: 'Attendance', values: [50, 75, 50, 75, 100], description: 'Share of marked sessions attended each week' },
  { label: 'Quizzes', values: [35, 55, 50, 70, 85], description: 'Example weekly quiz scores' },
];

export function LearningProgress() {
  const [selected, setSelected] = useState(0);
  const metric = metrics[selected];
  const points = metric.values.map((value, index) => [32 + index * 134, 174 - value * 1.4] as const);
  const line = points.map(point => point.join(',')).join(' ');
  return <>
  <section className="ridgeline-learning" id="how-it-works" aria-labelledby="landing-progress-title" data-reveal>
  <div className="landing-shell landing-progress">
    <img className="ridgeline-study" src={studyArt} alt="" loading="lazy" width="620" height="362" />
    <div>
      <p className="landing-kicker">Student workspace</p>
      <h2 id="landing-progress-title">Join live or catch up later.</h2>
      <p className="landing-lede">Your dashboard brings lessons, attendance, and assessment results together, so you can decide what to revisit next.</p>
      <ul className="landing-feature-list">
        <li><Clapperboard aria-hidden="true" /><div><strong>Learn live or on your schedule</strong><p>Join scheduled sessions and revisit recordings after they’re published.</p></div></li>
        <li><CalendarCheck aria-hidden="true" /><div><strong>See attendance and progress</strong><p>Check completed lessons and attendance as your course moves forward.</p></div></li>
        <li><BookOpen aria-hidden="true" /><div><strong>Put your knowledge to the test</strong><p>Take quizzes and review results after your teacher releases them.</p></div></li>
      </ul>
    </div>
  </div></section>
    <section className="ridgeline-progress-band" data-reveal>
    <figure className="landing-shell landing-chart" aria-labelledby="landing-chart-title">
      <figcaption>
        <span>My progress / Illustrative dashboard</span>
        <h3 id="landing-chart-title">Five weeks of learning</h3>
        <p>Illustrative data, not actual student results.</p>
      </figcaption>
      <div className="landing-chart-controls" role="group" aria-label="Progress metric">
        {metrics.map(({ label }, index) => <button key={label} type="button" aria-pressed={selected === index}
          onClick={() => setSelected(index)}>{label}</button>)}
      </div>
      <div aria-live="polite">
        <p className="landing-chart-caption">{metric.description} (%)</p>
        <div className="ridgeline-plot-layout">
          <div className="ridgeline-week"><strong>{metric.values.at(-1)}%</strong><span>Week 5 of 5</span></div>
          <div className="ridgeline-plot" key={metric.label}>
            <svg viewBox="0 0 600 190" aria-hidden="true">
              <defs><linearGradient id="ridgeline-area" x2="0" y2="1"><stop stopColor="#960327" /><stop offset="1" stopColor="#960327" stopOpacity="0" /></linearGradient></defs>
              {[34, 104, 174].map(y => <line key={y} x1="32" x2="568" y1={y} y2={y} />)}
              <polygon points={`32,174 ${line} 568,174`} fill="url(#ridgeline-area)" />
              <polyline points={line} />
              {points.map(([x, y], index) => <g key={x} transform={`translate(${x},${y})`}>
                <circle r="5" /><text y="-13">{metric.values[index]}%</text>
              </g>)}
            </svg>
            <ol className="ridgeline-weeks" aria-label={metric.description}>{metric.values.map((value, index) =>
              <li key={index}>Week {index + 1}<span className="visually-hidden">: {value}%</span></li>)}</ol>
          </div>
        </div>
      </div>
    </figure>
  </section></>;
}

const questions = [
  { title: 'How do I choose between School and College courses?', answer: <>School courses offer Basic, Intermediate, and Advanced levels. College courses are listed separately. The suggested ages are a starting point, not an enrollment requirement.</> },
  { title: 'Do I need coding experience to get started?', answer: <>Start with the Basic pathway if coding is new to you. Check the <a href="/courses">course description</a> for prerequisites before enrolling.</> },
  { title: 'How do I enroll, and is it free?', answer: <>Create a student account, verify your email, and open a course that is accepting students. Courses marked “Free enrollment” do not require payment.</> },
  { title: 'What if I miss a live class?', answer: <>Look in your course workspace for a recording after your teacher publishes it. You can revisit published lessons and recordings while you have access to the course.</> },
  { title: 'Where can I see my progress and assessment results?', answer: <>Sign in and open your student dashboard or course workspace to see completed lessons, attendance, and released assessment results.</> },
  { title: 'Does every course award a certificate?', answer: <>Certificates depend on the course’s eligibility rules and issuance. If one is issued to you, it appears in your student workspace.</> },
  { title: 'Who can help with an account or course question?', answer: <>Use private course Messages to reach an assigned teacher. For account access, contact your institution’s AI Buddy administrator or visit <a href="/contact">Contact Us</a>.</> },
];

export function LandingHelp() {
  return <>
    <section id="faq" className="landing-shell landing-faq" aria-labelledby="landing-faq-title" data-reveal>
      <div>
        <p className="landing-kicker">Before you start</p>
        <h2 id="landing-faq-title">Before you begin</h2>
        <a className="landing-text-link" href="#contact">Still have a question? <ArrowRight size={18} aria-hidden="true" /></a>
      </div>
      <div className="landing-questions">
        {questions.map(({ title, answer }) => <details key={title}>
          <summary>{title}<Plus size={19} aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>)}
      </div>
    </section>
    <section id="contact" className="landing-contact" aria-labelledby="landing-contact-title" data-reveal>
      <div className="landing-shell landing-contact-inner">
        <div>
          <p className="landing-kicker">Contact</p>
          <h2 id="landing-contact-title">Need a hand?</h2>
          <p>Find the right place to ask your question.</p>
        </div>
        <div className="landing-contact-links">
          <a href="/login"><MessageCircle aria-hidden="true" /><span><strong>Ask your teacher</strong><small>Sign in to use your course Messages.</small></span><ArrowRight size={18} aria-hidden="true" /></a>
          <a href="/forgot-password"><CircleHelp aria-hidden="true" /><span><strong>Reset your password</strong><small>Get back into your AI Buddy account.</small></span><ArrowRight size={18} aria-hidden="true" /></a>
          <a href="/contact"><GraduationCap aria-hidden="true" /><span><strong>Institution and account support</strong><small>Find help through your institution.</small></span><ArrowRight size={18} aria-hidden="true" /></a>
        </div>
      </div>
      <img className="ridgeline-support-art" src={trailArt} alt="" loading="lazy" width="676" height="482" />
    </section>
    <section className="ridgeline-final" data-reveal><div className="landing-shell">
      <h2>Your next step starts here.</h2>
      <a className="landing-button" href="/courses">Explore all courses <ArrowRight size={18} aria-hidden="true" /></a>
    </div></section>
  </>;
}
