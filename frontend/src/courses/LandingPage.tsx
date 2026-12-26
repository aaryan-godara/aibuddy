import { useEffect, useRef } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import logo from '../assets/ai-buddy-logo-transparent.png';
import { schoolLevels } from './course-ui';
import { useScrollSteps } from './useScrollSteps';
import { ImpactHero, LandingHelp, LearningProgress } from './LandingShowcase';
import { Certification, CollegePathways, ProjectsAndStructure, SloganStrip, TrackSelector, Wordmark } from './LandingSections';
import './landing.css';

const schoolPaths = [
  { level: 'BASIC', ages: 'Ages 6–10', name: 'Discover', modules: 10, focus: 'Start with an idea', detail: 'Build confidence with AI tools.' },
  { level: 'INTERMEDIATE', ages: 'Ages 11–14', name: 'Create', modules: 16, focus: 'Connect tools into apps', detail: 'Build working AI applications.' },
  { level: 'ADVANCED', ages: 'Ages 15–17', name: 'Lead', modules: 12, focus: 'Build intelligent systems', detail: 'Explore agents, data and leadership.' },
] as const;

const pathRoute = 'M125 196 Q250 66 375 148 Q500 18 625 100 Q750 -30 875 52';

function LearningPaths() {
  const { panel, selected, select } = useScrollSteps(schoolPaths.length + 1);
  function cardProps(index: number) {
    return {
      'data-highlighted': selected === index,
      onPointerMove(event: React.PointerEvent) {
        if (event.pointerType === 'mouse') select(index);
      },
      onPointerLeave: () => select(undefined),
      onFocus: () => select(index),
      onBlur: () => select(undefined),
    };
  }
  return <section className="landing-shell landing-paths" id="learning-paths" aria-labelledby="learning-paths-title" data-reveal>
    <div className="landing-section-heading">
      <div>
        <p className="landing-kicker">Learning paths</p>
        <h2 id="learning-paths-title">Start with <em>Discover.</em><br />Climb to Lead<span>.</span></h2>
        <p>Build through the school levels or choose a college pathway.</p>
      </div>
    </div>
    <div className="landing-path-groups" ref={panel}>
      <svg className="ridgeline-route" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
        <path d={pathRoute} />
        {[196, 148, 100, 52].map((y, index) => <circle key={y} cx={125 + 250 * index} cy={y} r="6" />)}
        <circle className="route-accent" r="5" style={{ offsetPath: `path("${pathRoute}")` }} />
      </svg>
      <section className="landing-school-grid" aria-labelledby="school-paths-title">
        <h3 className="visually-hidden" id="school-paths-title">School</h3>
        {schoolPaths.map(({ level, ages, name, modules, focus, detail }, index) => <article className="landing-path-card" key={level} {...cardProps(index)}>
          <div className="landing-path-meta"><span>{schoolLevels[level]} &middot; {ages}</span><span>{modules} modules</span></div>
          <span className="ridgeline-node" aria-hidden="true">0{index + 1}</span>
          <h4><a className="stretched-course-link" href={`/courses?audience=SCHOOL&schoolLevel=${level}`}>
            {name}<span className="visually-hidden"> &mdash; {schoolLevels[level]} school courses, {ages}</span>
          </a></h4>
          <p className="landing-path-focus">{focus}</p>
          <p>{detail}</p>
          <ArrowRight className="landing-path-arrow" size={20} aria-hidden="true" />
        </article>)}
      </section>
      <section className="landing-college-grid" aria-labelledby="college-path-title">
        <h3 className="visually-hidden" id="college-path-title">College</h3>
        <article className="landing-path-card" {...cardProps(schoolPaths.length)}>
          <div className="landing-path-meta"><span>College track &middot; Ages 18+</span><span>4 pathways</span></div>
          <span className="ridgeline-node" aria-hidden="true">04</span>
          <h4><a className="stretched-course-link" href="/courses?audience=COLLEGE">College<span className="visually-hidden"> courses</span></a></h4>
          <p className="landing-path-focus">Build a portfolio</p>
          <p>Develop AI and coding skills alongside your studies.</p>
          <ArrowRight className="landing-path-arrow" size={20} aria-hidden="true" />
        </article>
      </section>
    </div>
  </section>;
}

export function LandingPage() {
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!main.current || !('IntersectionObserver' in window) ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.add('landing-in-view');
        observer.unobserve(target);
      });
    }, { threshold: 0.13 });
    main.current.querySelectorAll('[data-reveal]').forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return <div className="landing">
    <a className="landing-skip" href="#landing-main">Skip to content</a>
    <header className="landing-shell landing-header">
      <a className="landing-brand" href="/"><img src={logo} alt="AI Buddy" /></a>
      <nav aria-label="Public navigation">
        <a href="#learning-paths">Paths</a>
        <a href="/courses">Courses</a>
        <a href="#faq">FAQs</a>
        <a href="#footer-contact">Contact</a>
      </nav>
      <form className="landing-search" role="search" action="/courses">
        <button type="submit" aria-label="Search courses"><Search size={19} aria-hidden="true" /></button>
        <input type="search" name="q" aria-label="Search courses" placeholder="Search courses" maxLength={160} />
      </form>

      <a className="landing-button" href="/login">Sign in</a>
    </header>
    <main id="landing-main" ref={main}>
      <ImpactHero />
      <SloganStrip />
      <Certification />
      <TrackSelector />
      <LearningPaths />
      <CollegePathways />
      <ProjectsAndStructure />
      <LearningProgress />
      <LandingHelp />
      <Wordmark />
    </main>
  </div>;
}
