import type { CSSProperties } from 'react';
import { useCurriculumMotion } from './useCurriculumMotion';
import './landing-curriculum.css';

const curriculum = [
  { number: '38', title: 'School', accent: 'modules', tag: 'School track',
    description: 'Across Discover, Create and Lead — 10, 16 and 12 modules per level.',
    steps: [['Discover', 10], ['Create', 16], ['Lead', 12]] },
  { number: '03', title: 'Levels,', accent: 'both tracks', tag: 'Basic → Advanced',
    description: 'Basic, Intermediate and Advanced in school and in every college pathway.',
    steps: [['Basic'], ['Intermediate'], ['Advanced']] },
  { number: '04', title: 'College', accent: 'pathways', tag: 'College track',
    description: 'Forward Deployed, Generative AI, Agentic AI and GTM Engineering.',
    steps: [['Forward Deployed'], ['Generative AI'], ['Agentic AI'], ['GTM Engineering']] },
  { number: '03', title: 'LMS', accent: 'portals', tag: 'On the LMS',
    description: 'Student, Teacher and Admin — classes, recordings and materials in one place.',
    steps: [['Student'], ['Teacher'], ['Admin']] },
] as const;

function RollingNumber({ value }: { value: string }) {
  return <div className="curriculum-number">
    <span className="visually-hidden">{value}.</span>
    <div className="curriculum-digits" aria-hidden="true">
      {Array.from(value, (digit, index) => <span className="curriculum-digit" key={index}>
        <span className="curriculum-digit-track" style={{ '--digit-value': Number(digit) } as CSSProperties}>
          {Array.from({ length: Number(digit) + 1 }, (_, number) => <span key={number}>{number}</span>)}
        </span>
      </span>)}
      <span className="curriculum-period" />
    </div>
  </div>;
}

export function LandingCurriculum() {
  const { listRef, expanded, toggle } = useCurriculumMotion();

  return <section className="program-shell program-structure" aria-labelledby="curriculum-title">
    <div className="program-structure-intro">
      <p className="program-label">The structure</p>
      <h2 className="program-heading" id="curriculum-title">Built to take<br />you <em>further.</em></h2>
      <p>A clear pathway from a first idea to leading with AI — for school and college, kept separate at every step.</p>
    </div>
    <div className="curriculum-list" ref={listRef}>
      {curriculum.map(({ number, title, accent, description, tag, steps }, index) => {
        const titleId = `curriculum-title-${index}`;
        const detailId = `curriculum-detail-${index}`;
        const portals = index === curriculum.length - 1;
        return <article className="curriculum-row" key={title} id={portals ? 'abx-portals' : undefined} data-expanded={expanded === index}>
          <div className="curriculum-rule" aria-hidden="true" />
          <div className="curriculum-summary">
            <RollingNumber value={number} />
            <div className="curriculum-copy">
              <div className="curriculum-heading">
                <h3 id={titleId}>{title} <em>{accent}</em></h3>
                {portals && <a className="curriculum-login" href="/login">Sign in to the LMS
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3H13V12" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
                </a>}
              </div>
              <p>{description}</p>
            </div>
            <span className="curriculum-tag">{tag}</span>
            <button className="curriculum-toggle" type="button" aria-labelledby={titleId}
              aria-controls={detailId} aria-expanded={expanded === index} onClick={() => toggle(index)}>
              <span aria-hidden="true">+</span>
            </button>
          </div>
          <div className="curriculum-detail" id={detailId} aria-hidden={expanded !== index}>
            <ul className="curriculum-detail-content" data-segments={steps.length}>
              {steps.map(([label, modules], step) => <li key={label} style={{ '--segment-weight': modules ?? 1 } as CSSProperties}>
                <span className="curriculum-segment" aria-hidden="true" />
                <span className="curriculum-step-number">{modules ?? String(step + 1).padStart(2, '0')}</span> {label}
              </li>)}
            </ul>
          </div>
        </article>;
      })}
    </div>
  </section>;
}
