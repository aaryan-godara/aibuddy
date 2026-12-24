import { useEffect, useRef, useState } from 'react';
import { ArrowRight, School, Search } from 'lucide-react';
import logo from '../assets/ai-buddy-logo-transparent.png';
import { ThemeToggle } from '../ThemeToggle';
import { Cover, courseCategory, courseHref, Load, schoolLevels } from './course-ui';
import type { Course } from './course-ui';
import { Collaboration, ImpactHero, LandingHelp, LearningProgress } from './LandingShowcase';
import './landing.css';

const schoolPaths = [
  { level: 'BASIC', ages: 'Ages 6–10', detail: 'Start with the basics of AI and coding.' },
  { level: 'INTERMEDIATE', ages: 'Ages 11–14', detail: 'Build on the basics with more practice.' },
  { level: 'ADVANCED', ages: 'Ages 15–17', detail: 'Explore more advanced AI and coding topics.' },
] as const;

function LearningPaths() {
  const [institution, setInstitution] = useState(false);

  return <section className="landing-shell landing-paths" id="learning-paths"
    aria-labelledby="learning-paths-title" data-reveal>
    <div className="landing-section-heading">
      <div>
        <p className="landing-kicker">Learning paths</p>
        <h2 id="learning-paths-title">Where will you begin?</h2>
        <p>{institution ? 'Find the right contact for your school or college.'
          : 'Use these suggested ages to find a starting point that suits you.'}</p>
      </div>
      <div className="landing-audience" role="group" aria-label="Choose your audience">
        <button type="button" aria-pressed={!institution} onClick={() => setInstitution(false)}>Students</button>
        <button type="button" aria-pressed={institution} onClick={() => setInstitution(true)}>Institutions</button>
      </div>
    </div>
    {institution ? <div className="landing-institution">
      <School size={30} aria-hidden="true" />
      <div><h3>Bring AI learning to your institution</h3>
        <p>Explore the School and College catalog or find your institution’s contact and support options.</p></div>
      <div className="landing-institution-actions">
        <a className="landing-button" href="/contact">Contact and support <ArrowRight size={19} aria-hidden="true" /></a>
        <a href="/courses">View course catalog</a>
      </div>
    </div> : <div className="landing-path-groups">
      <svg className="ridgeline-route" viewBox="0 0 1200 240" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 216 C115 236 170 121 260 162 S414 139 491 130 S617 145 696 105 S840 111 920 68 S1080 47 1200 5" />
      </svg>
      <section aria-labelledby="school-paths-title">
        <h3 id="school-paths-title">School</h3>
        <div className="landing-school-grid">
          {schoolPaths.map(({ level, ages, detail }, index) => <article className="landing-path-card" key={level}>
            <span className="ridgeline-node" aria-hidden="true">0{index + 1}</span>
            <p className="landing-path-age">School / {ages}</p>
            <h4><a className="stretched-course-link" href={`/courses?audience=SCHOOL&schoolLevel=${level}`}>
              {schoolLevels[level]}<span className="visually-hidden"> school courses, {ages}</span>
            </a></h4>
            <p>{detail}</p>
            <ArrowRight className="landing-path-arrow" size={20} aria-hidden="true" />
          </article>)}
        </div>
      </section>
      <section aria-labelledby="college-path-title">
        <h3 id="college-path-title">College</h3>
        <article className="landing-path-card landing-path-college">
          <span className="ridgeline-node" aria-hidden="true">04</span>
          <p className="landing-path-age">College / Ages 18+</p>
          <h4><a className="stretched-course-link" href="/courses?audience=COLLEGE">College courses</a></h4>
          <p>Develop AI and coding skills alongside your studies.</p>
          <ArrowRight className="landing-path-arrow" size={20} aria-hidden="true" />
        </article>
      </section>
    </div>}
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
        <a href="#collaboration">Collaboration</a>
        <a href="#faq">FAQs</a>
        <a href="#contact">Support</a>
      </nav>
      <form className="landing-search" role="search" action="/courses">
        <button type="submit" aria-label="Search courses"><Search size={19} aria-hidden="true" /></button>
        <input type="search" name="q" aria-label="Search courses" placeholder="Search courses" maxLength={160} />
      </form>
      <ThemeToggle />
      <a className="landing-button" href="/login">Sign in</a>
    </header>
    <main id="landing-main" ref={main}>
      <ImpactHero />
      <LearningPaths />
      <Collaboration />
      <div className="ridgeline-library">
      <section className="landing-shell landing-popular" aria-labelledby="popular-title" data-reveal>
        <div className="landing-section-heading">
          <div><p className="landing-kicker">Course library</p><h2 id="popular-title">Popular courses</h2></div>
          <form className="landing-search ridgeline-library-search" role="search" action="/courses">
            <button type="submit" aria-label="Search the library"><Search size={18} aria-hidden="true" /></button>
            <input type="search" name="q" aria-label="Search the course library" placeholder="Search courses" maxLength={160} />
          </form>
        </div>
        <Load<Course[]> endpoint="/courses/popular" loading="Loading popular courses…">{courses => courses.length
          ? <div className="landing-grid">{courses.slice(0, 3).map(course => <article className="landing-card" key={course.id}>
              <Cover course={course} />
              <div>
                <p>{courseCategory(course)}</p>
                <h3><a className="stretched-course-link" href={courseHref(course)}>{course.title}</a></h3>
                <p className="landing-enrollment">{course.enrolled ? 'Enrolled'
                  : course.enrollmentOpen ? 'Free enrollment' : 'Enrollment closed'}</p>
              </div>
            </article>)}</div>
          : <p className="workspace-panel">No published courses to browse yet.</p>}
        </Load>
        <a className="landing-text-link ridgeline-all" href="/courses">View all courses <ArrowRight size={18} aria-hidden="true" /></a>
      </section>
      </div>
      <LearningProgress />
      <LandingHelp />
    </main>
  </div>;
}
