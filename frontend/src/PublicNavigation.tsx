import { Search } from 'lucide-react';
import logo from './assets/ai-buddy-logo-transparent.png';

function PublicNavLinks({ onHomepage }: { onHomepage: boolean }) {
  const home = onHomepage ? '' : '/';
  return <>
    <a href={home + '#learning-paths'}>Paths</a>
    <a href="/courses">Courses</a>
    <a href={home + '#faq'}>FAQs</a>
    <a href="/contact" aria-current={/^\/contact\/?$/.test(location.pathname) ? 'page' : undefined}>Contact</a>
  </>;
}

export function PublicPageHeader({ label = 'Public navigation', onHomepage = false }: { label?: string; onHomepage?: boolean }) {
  return <header role="banner" className={`landing-shell landing-header${onHomepage ? '' : ' public-page-header'}`}>
    <a className="landing-brand" href="/"><img src={logo} alt="AI Buddy" /></a>
    <nav aria-label={label}>
      <PublicNavLinks onHomepage={onHomepage} />
    </nav>
    <form className="landing-search" role="search" action="/courses">
      <button type="submit" aria-label="Search courses"><Search size={19} aria-hidden="true" /></button>
      <input type="search" name="q" aria-label="Search courses" placeholder="Search courses" maxLength={160} />
    </form>
    <a className="landing-button" href="/login">Sign in</a>
  </header>;
}
