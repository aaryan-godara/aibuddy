import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useScrollSteps } from './useScrollSteps';
import { LandingCurriculum } from './LandingCurriculum';
import buddy from '../assets/ai-buddy-dark.png';
import { PartnerLogos } from '../PartnerLogos';
import campus from '../assets/iit-kharagpur-aerial.webp';
import school from '../assets/section-school.jpg';
import college from '../assets/section-college.jpg';
import institution from '../assets/section-institution.jpg';
import pathways from './landing-pathways.json';
import './landing-sections.css';
export { Wordmark } from './LandingWordmark';

const marqueePhrases = [
  { text: 'Pick a project', outline: false },
  { text: 'Build with a mentor', outline: true },
  { text: 'Show what you made', outline: false },
  { text: 'Present it', outline: true },
  { text: 'Lead with it', outline: false },
];
const editorialPhrases = [
  { text: 'Discover AI', outline: false },
  { text: 'Create with AI', outline: true },
  { text: 'Lead with AI', outline: false },
  { text: 'Explore AI Careers', outline: true },
  { text: 'Build Your Portfolio', outline: false },
];

export function ProjectMarquee({ editorial = false }: { editorial?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const group = track?.firstElementChild;
    if (!track || !group) return;

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let groupWidth = 0;
    let frame = 0;
    const schedule = () => {
      if (frame || reducedMotion.matches) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (reducedMotion.matches || !groupWidth) return;
        // The reference moves 0.55px left per pixel scrolled down, wrapping at one repeat.
        const offset = ((window.scrollY * .55 % groupWidth) + groupWidth) % groupWidth;
        track.style.transform = `translateX(${-offset}px)`;
      });
    };
    const measure = () => {
      groupWidth = group.getBoundingClientRect().width;
      schedule();
    };
    const updateMotion = () => {
      if (reducedMotion.matches) track.style.removeProperty('transform');
      else measure();
    };

    const resize = new ResizeObserver(measure);
    resize.observe(group);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pageshow', schedule);
    reducedMotion.addEventListener('change', updateMotion);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pageshow', schedule);
      reducedMotion.removeEventListener('change', updateMotion);
      track.style.removeProperty('transform');
    };
  }, []);

  return <div className={`project-marquee project-marquee--${editorial ? 'editorial' : 'hero'}`} aria-hidden="true">
    <div className="project-marquee-track" ref={trackRef}>
      {[0, 1, 2].map(copy => <div className="project-marquee-group" key={copy}>
        {(editorial ? editorialPhrases : marqueePhrases).map(({ text, outline }) => <span className={outline ? 'outline' : undefined} key={text}>
          {text} {editorial ? <svg viewBox="0 0 30 30" aria-hidden="true">
            <path d="M15 0Q18 12 30 15Q18 18 15 30Q12 18 0 15Q12 12 15 0" />
          </svg> : <i>✦</i>}
        </span>)}
      </div>)}
    </div>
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
    <div className="cert-bar" data-reveal><div className="cert-bar-inner">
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

export function ProjectsAndStructure() {
  return <div className="program-editorial">
    <div id="abx-projects"><ProjectMarquee editorial /></div>
    <LandingCurriculum />
  </div>;
}
