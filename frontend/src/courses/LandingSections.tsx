import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useScrollSteps } from './useScrollSteps';
import { brandTagline } from '../branding';
import buddy from '../assets/ai-buddy-dark.png';
import { PartnerLogos } from '../PartnerLogos';
import campus from '../assets/section-campus.jpg';
import school from '../assets/section-school.jpg';
import college from '../assets/section-college.jpg';
import institution from '../assets/section-institution.jpg';
import pathways from './landing-pathways.json';
import './landing-sections.css';
export { Wordmark } from './LandingWordmark';

export function SloganStrip() {
  return <div className="abx strip" aria-hidden="true">
    <div className="strip-track">{Array.from({ length: 12 }, (_, index) =>
      <span key={index}>{brandTagline}<i>✦</i></span>)}</div>
  </div>;
}

export function Certification() {
  return <section className="abx cert" id="collaboration" aria-labelledby="cert-title">
    <img className="cert-bg" src={campus} alt="" loading="lazy" />
    <div className="cert-shade" />
    <div className="wrap cert-inner"><div className="cert-copy">
      <div className="cert-brand">
        <PartnerLogos />
        <div><p className="cert-inst">IIT Kharagpur</p>
          <p className="cert-sub">Certification through the Innovation &amp; Incubation Cell (IIC)</p></div>
      </div>
      <h2 id="cert-title"><span>Certificate in</span><span className="cert-main">AI <em>Essentials</em></span>
        <span>for School Students</span></h2>
      <p>A hands-on introduction to artificial intelligence. Explore how AI tools work, where they can help, and how to use them responsibly.</p>
      <div className="cert-ctas">
        <a className="btn" href="#abx-tracks">Program details <span aria-hidden="true">→</span></a>
        <a className="cert-explore" href="#learning-paths">School track <span aria-hidden="true">↓</span></a>
      </div>
      <div className="cert-path"><small>The school pathway</small><b>Discover <i>→</i> Create <i>→</i> Lead</b></div>
    </div></div>
    <p className="cert-cap">IIT Kharagpur · Main building</p>
    <div className="cert-bar"><div className="wrap cert-bar-inner">
      <div className="cert-lockup">
        <img className="bar-ai" src={buddy} alt="AI Buddy" />
        <span className="bar-divider" aria-hidden="true" />
        <PartnerLogos decorative />
        <span><b>AI Buddy × IIC, IIT Kharagpur</b><small>Innovation &amp; Incubation Cell</small></span>
      </div>
      <a className="cert-bar-link" href="https://iic-iitkgp.vercel.app" target="_blank" rel="noopener noreferrer">
        Visit the IIC website <span aria-hidden="true">↗</span>
      </a>
    </div></div>
  </section>;
}

function SectionHead({ label, title, children }: { label: string; title: ReactNode; children: ReactNode }) {
  return <div className="section-head"><p className="eyebrow">{label}</p><h2>{title}</h2><p>{children}</p></div>;
}

const levels = ['Basic', 'Intermediate', 'Advanced'];

type DeckItem = {
  name: string;
  promise: string;
  label: string;
  body: ReactNode | ((level: number, choose: (index: number) => void) => ReactNode);
};

function Deck({ id, items, kind }: { id: string; kind: 'aud' | 'path'; items: DeckItem[] }) {
  const steps = kind === 'path' ? levels.length : 1;
  const { panel, selected, select } = useScrollSteps(items.length * steps);
  const active = Math.floor(selected / steps);

  return <div className={kind + '-track'}>
    <div className={kind + '-panels'} ref={panel}>
      {items.map(({ name, promise, label, body }, index) => {
        const choose = (level: number) => select(index * steps + level);
        const level = active === index ? selected % steps : index < active ? steps - 1 : 0;
        return <article key={name} className={kind + '-panel' + (index === active ? ' active' : '')}
          data-num={String(index + 1).padStart(2, '0')}
          onPointerMove={event => {
            if (event.pointerType === 'mouse' && index !== active &&
                !panel.current?.querySelector(':focus-visible')) choose(0);
          }}>
          <span className={kind + '-num'}>{label}</span>
          <h3><button type="button" className="deck-title" aria-controls={id + '-' + index}
            aria-pressed={active === index} onClick={() => choose(active === index ? level : 0)}>{name}</button></h3>
          <p className={kind + '-promise'}>{promise}</p>
          <div id={id + '-' + index} className={kind + '-body'}>
            {typeof body === 'function' ? body(level, choose) : body}
          </div>
          <span className={kind + '-arrow'} aria-hidden="true">→</span>
        </article>;
      })}
    </div>
  </div>;
}

const tracks = [
  { name: 'School', promise: 'start with an idea', image: school,
    description: 'Start with an idea and build your way up, from a first comic to a working AI system.',
    chips: ['Discover · Basic', 'Create · Intermediate', 'Lead · Advanced', '38 modules'],
    href: '#learning-paths', action: 'School levels' },
  { name: 'College', promise: 'build your portfolio', image: college,
    description: 'Choose an engineering pathway and build portfolio projects around real problems.',
    chips: ['Forward Deployed', 'Generative AI', 'Agentic AI', 'GTM Engineering'],
    href: '#abx-college', action: 'Open the pathways' },
  { name: 'Institution', promise: 'bring AI to campus', image: institution,
    description: 'Bring AI Buddy to your campus with programs for your students and LMS portals for teachers and administrators.',
    chips: ['Schools', 'Colleges', 'Teacher portal', 'Admin portal'],
    href: '#abx-portals', action: 'Explore LMS portals' },
];

export function TrackSelector() {
  return <section className="abx doors-sec" id="abx-tracks"><div className="wrap">
    <SectionHead label="Start here" title={<>Three tracks<span className="dot">.</span><br /><em>Pick yours.</em></>}>
      Scroll through the tracks or select one to see what you can build, which skills you’ll learn and how to bring AI Buddy to your campus.
    </SectionHead>
    <Deck id="track" kind="aud" items={tracks.map(({ name, promise, image, description, chips, href, action }, index) => ({
      name, promise, label: 'Track 0' + (index + 1) + (index === 2 ? ' · For campuses' : ' · For students'),
      body: <><div className="aud-img"><img src={image} alt="" loading="lazy" /></div>
        <p className="aud-desc">{description}</p><div className="aud-chips">{chips.map(chip => <span key={chip}>{chip}</span>)}</div>
        <a className="btn aud-cta" href={href}>{action} <span aria-hidden="true">→</span></a></>,
    }))} />
  </div></section>;
}

function PathwayContent({ name, content, level, choose }: {
  name: string; content: typeof pathways[number]['levels']; level: number; choose: (index: number) => void;
}) {
  const { desc, topics, project } = content[level];
  return <>
    <div className="path-levels" role="group" aria-label={name + ' level'}>{levels.map((label, index) =>
      <button key={label} type="button" aria-pressed={level === index} onClick={() => choose(index)}>{label}</button>)}</div>
    <div key={level} className="path-selection">
      <p className="path-desc">{desc}</p>
      <ul className="path-topics">{topics.map(topic => <li key={topic}>{topic}</li>)}</ul>
      <div className="path-build"><span>You will build · {levels[level]}</span><b>{project.title}</b><p>{project.text}</p></div>
    </div>
  </>;
}

export function CollegePathways() {
  return <section className="abx college-sec" id="abx-college"><div className="wrap">
    <SectionHead label="Track 02 · College" title={<>Four pathways<span className="dot">.</span><br /><em>One</em> is your role<span className="dot">.</span></>}>
      Scroll through each role and its three levels, or choose a level to see the topics and the project you’ll build.
    </SectionHead>
    <Deck id="pathway" kind="path" items={pathways.map(({ name, promise, levels: content }, index) => ({
      name, promise, label: 'Pathway 0' + (index + 1),
      body: (level, choose) => <PathwayContent name={name} content={content} level={level} choose={choose} />,
    }))} />
    <div className="college-note"><p>Each pathway ends with a project for your portfolio.</p>
      <a className="btn" href="#abx-projects">Student projects <span aria-hidden="true">→</span></a></div>
  </div></section>;
}

const verbs = ['Pick a project', 'Build with a mentor', 'Show what you made', 'Present it', 'Lead with it'];
const structure = [
  [38, 'School', 'modules', 'Across Discover, Create and Lead: 10, 16 and 12 modules per level.', 'School track'],
  [3, 'Levels,', 'both tracks', 'Basic, Intermediate and Advanced in school and in every college pathway.', 'Basic → Advanced'],
  [4, 'College', 'pathways', 'Forward Deployed, Generative AI, Agentic AI and GTM Engineering.', 'College track'],
  [3, 'LMS', 'portals', 'Student, Teacher and Admin bring classes, recordings and materials together.', 'On the LMS'],
] as const;

function ProgramCount({ total }: { total: number }) {
  const [count, setCount] = useState(total);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion:reduce)');
    let frame = 0;
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      if (reduced.matches) return;
      const start = performance.now();
      function tick(now: number) {
        const progress = reduced.matches ? 1 : Math.min((now - start) / 1800, 1);
        setCount(Math.round(total * (1 - (1 - progress) ** 3)));
        if (progress < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }, { threshold: .35 });
    observer.observe(ref.current!);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [total]);
  return <span className="big" ref={ref}><span className="visually-hidden">{total} </span>
    <span aria-hidden="true">{String(count).padStart(2, '0')}<i>.</i></span></span>;
}

export function ProjectsAndStructure() {
  return <>
    <section className="abx projects-sec" id="abx-projects"><div className="wrap">
      <SectionHead label="Student projects" title={<>Don’t just learn AI<span className="dot">.</span> <em>Ship</em> something<span className="dot">.</span></>}>
        Take a project from a first sketch to a classroom demo with help from a mentor.
      </SectionHead>
    </div><div className="verb-strip" aria-hidden="true"><div className="verb-track">
      {[...verbs, ...verbs, ...verbs, ...verbs].map((verb, index) => <span key={index} className={index % verbs.length % 2 ? 'outline' : undefined}>
        {verb}<i>✦</i></span>)}
    </div></div></section>
    <section className="abx impact"><div className="wrap">
      <SectionHead label="The structure" title={<>Built to take you <em>further.</em></>}>
        School students progress through three levels. College students choose a role and build a portfolio.
      </SectionHead>
      {structure.map(([total, lead, end, text, tag], index) => <div key={lead} className="impact-row"
        id={index === 3 ? 'abx-portals' : undefined}>
        <ProgramCount total={total} /><div><h3>{lead} <em>{end}</em></h3><p>{text}</p>
          {index === 3 && <a href="/login">Sign in to the LMS <span aria-hidden="true">↗</span></a>}</div>
        <span className="row-tag">{tag}</span>
      </div>)}
    </div></section>
  </>;
}
