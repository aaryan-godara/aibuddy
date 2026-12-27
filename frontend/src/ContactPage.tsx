import { ArrowUpRight, Globe, Mail, Phone } from 'lucide-react';
import type { FormEvent } from 'react';
import { PublicPageHeader } from './PublicNavigation';
import './contact.css';

const inbox = 'admin@myaibuddy.in';
const contactLinks = [
  { label: 'Email', text: inbox, href: `mailto:${inbox}`, Icon: Mail },
  { label: 'Phone', text: '+91 88278 52240', href: 'tel:+918827852240', Icon: Phone },
  { label: 'AI Buddy LMS', text: 'lms.myaibuddy.in', href: 'https://lms.myaibuddy.in', Icon: Globe },
];

function openEmailDraft(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const form = event.currentTarget;
  const message = form.elements.namedItem('message') as HTMLTextAreaElement;
  const text = message.value.trim();
  if (!text) {
    message.setCustomValidity('Enter a message.');
    message.reportValidity();
    return;
  }
  const fields = new FormData(form);
  const replyEmail = String(fields.get('email')).trim();
  const subject = String(fields.get('subject')).trim();
  const body = `Reply to: ${replyEmail}\r\n\r\n${text.replace(/\r?\n/g, '\r\n')}`;
  const query = new URLSearchParams({ subject, body }).toString().replaceAll('+', '%20');
  location.assign(`mailto:${inbox}?${query}`);
}

export function ContactPage() {
  return <>
    <PublicPageHeader />
    <main className="contact-page" aria-labelledby="contact-title">
      <div className="contact-panel">
        <div className="contact-intro">
          <h1 id="contact-title">Contact <em>us.</em></h1>
          <p>Have a question about courses, enrollment, or using the LMS? Tell us how we can help.</p>
        </div>
        <form className="contact-form" aria-label="Email AI Buddy" onSubmit={openEmailDraft}>
          <label>Your email
            <input name="email" type="email" autoComplete="email" maxLength={254} required />
          </label>
          <label>Subject
            <input name="subject" type="text" maxLength={140} pattern={'.*\\S.*'} required />
          </label>
          <label>Message
            <textarea name="message" rows={5} maxLength={1500} required
              onInput={event => event.currentTarget.setCustomValidity('')} />
          </label>
          <button type="submit" className="contact-submit" aria-describedby="contact-draft-note">
            Open email draft <ArrowUpRight size={18} aria-hidden="true" />
          </button>
          <p id="contact-draft-note">Your email app opens a draft for you to send.</p>
        </form>
        <ul className="contact-methods">
          {contactLinks.map(({ label, text, href, Icon }) => (
            <li key={label}>
              <a href={href}>
                <Icon className="contact-icon" size={21} aria-hidden="true" />
                <span>
                  <span className="contact-label">{label}</span>
                  <span className="contact-value">{text}</span>
                </span>
                <ArrowUpRight className="contact-arrow" size={18} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  </>;
}
