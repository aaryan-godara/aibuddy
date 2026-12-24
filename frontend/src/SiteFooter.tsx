import { useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import logo from './assets/ai-buddy-logo-transparent.png';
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
      <a className="site-footer-brand" href="/" aria-label="AI Buddy homepage"><img src={logo} alt="" width="150" height="50" loading="lazy" /></a>
      <section id="footer-about" aria-labelledby="footer-about-title">
        <h2 id="footer-about-title">About Us</h2>
        <p><strong>{brandTagline}</strong></p>
        <p>AI Buddy is a learning workspace for School and College students, teachers and administrators, with live classes, recorded lessons, assessments and progress tracking.</p>
      </section>
      <section id="footer-contact" aria-labelledby="footer-contact-title">
        <h2 id="footer-contact-title">Contact Us</h2>
        <p>For course questions, <a href="/login">sign in</a> and use Messages for private help from your teacher or Discussions for questions the whole class can learn from.</p>
        <p>For account, enrollment or privacy help, contact your institution’s AI Buddy administrator. Teachers can use <a href="/teacher/support">Teacher support</a>.</p>
      </section>
      <nav aria-label="Footer">
        <a href="/#learning-paths">Learning pathways</a><a href="/courses">Course catalogue</a>
        <a href="/#faq">FAQs</a><a href="/forgot-password">Password recovery</a>
        <a href="/privacy" aria-current={path === '/privacy' ? 'page' : undefined}>Privacy Policy</a>
        <a href="/terms" aria-current={path === '/terms' ? 'page' : undefined}>Terms and Conditions</a>
      </nav>
      <div className="site-footer-bottom"><small>© {new Date().getFullYear()} AI Buddy</small>
        <a href="#root">Back to top <ArrowUp size={16} aria-hidden="true" /></a>
      </div>
    </div>
  </footer>;
}
