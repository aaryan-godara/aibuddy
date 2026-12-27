import { useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import logo from './assets/ai-buddy-dark.png';
import { PartnerLogos } from './PartnerLogos';
import { brandTagline } from './branding';

export function SiteFooter({ path }: { path: string }) {
  useEffect(() => {
    const anchor = location.hash.slice(1);
    if (anchor === 'footer-about' || anchor === 'footer-contact') {
      document.getElementById(anchor)?.scrollIntoView();
    }
  }, []);

  return <footer className="site-footer">
    <div className="site-footer-inner">
      <section id="footer-about" aria-labelledby="footer-about-title">
        <h2 className="visually-hidden" id="footer-about-title">About Us</h2>
        <a className="site-footer-brand" href="/" aria-label="AI Buddy homepage">
          <img src={logo} alt="" width="150" height="50" loading="lazy" />
        </a>
        <p className="site-footer-tagline">{brandTagline}</p>
      </section>
      <nav aria-label="Footer">
        <div className="site-footer-links">
          <h2>Explore</h2>
          <a href="/#learning-paths">Learning pathways</a>
          <a href="/courses?audience=SCHOOL">School courses</a>
          <a href="/courses?audience=COLLEGE">College courses</a>
          <a href="/#abx-projects">Student projects</a>
          <a href="/#faq">FAQs</a>
        </div>
        <div className="site-footer-links">
          <h2>Quick links</h2>
          <a href="/courses">Course catalogue</a>
          <a href="/forgot-password">Password recovery</a>
          <a href="/privacy" aria-current={path === '/privacy' ? 'page' : undefined}>Privacy Policy</a>
          <a href="/terms" aria-current={path === '/terms' ? 'page' : undefined}>Terms and Conditions</a>
        </div>
      </nav>
      <div className="site-footer-support">
        <section aria-labelledby="footer-partner-title">
          <h2 id="footer-partner-title">Certification through</h2>
          <a className="site-footer-partner" href="/#collaboration">
            <PartnerLogos decorative />
            <span>Innovation &amp; Incubation Cell<br />IIT Kharagpur</span>
          </a>
        </section>
        <section id="footer-contact" aria-labelledby="footer-contact-title">
          <h2 id="footer-contact-title">Contact Us</h2>
          <p><a href="/login">Sign in for course help</a> or use <a href="/teacher/support">Teacher support</a>.</p>
          <p><a href="/contact">Contact AI Buddy</a> for account or enrollment help.</p>
        </section>
      </div>
      <div className="site-footer-bottom"><small>© {new Date().getFullYear()} AI Buddy</small>
        <a href="#root">Back to top <ArrowUp size={16} aria-hidden="true" /></a>
      </div>
    </div>
  </footer>;
}
