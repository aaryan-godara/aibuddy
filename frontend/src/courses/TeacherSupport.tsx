import { formatIndiaTime } from '../india-time';
import { AuthForm } from '../identity/AuthForm';
import { noticeUpdate } from './NotificationBell';
import { post } from '../identity/api';
import { Load, PageHeading, Paging, Pill } from './course-ui';

type Ticket = { id: number; teacher: string; subject: string; body: string; createdAt: string; reply: string | null; repliedAt: string | null };

export function TeacherSupport({ admin }: { admin: boolean }) {
  const path = admin ? '/admin/support' : '/teacher/support';
  const before = new URLSearchParams(location.search).get('before') ?? '0';
  const ticket = new URLSearchParams(location.search).get('ticket');
  const query = ticket ? 'ticket=' + encodeURIComponent(ticket) : 'before=' + encodeURIComponent(before);
  return <>
    <PageHeading title={admin ? 'Teacher support inbox' : 'Contact admin'}
      description={admin ? 'Read and reply to private requests from teachers.' : 'Send a private request to the AI Buddy administration team.'} />
    {ticket && <p><a href={path}>All requests</a></p>}
    {!admin && !ticket && <section className="workspace-panel edit-panel">
      <AuthForm label="Send request" onSubmit={async fields => {
        await post(path, { subject: fields.get('subject'), body: fields.get('body') });
        location.assign(path);
      }}>
        <label>Subject<input name="subject" maxLength={160} required /></label>
        <label>Message<textarea name="body" maxLength={4000} required /></label>
      </AuthForm>
    </section>}
    <Load<Ticket[]> endpoint={`${path}?${query}`} refreshEvent={noticeUpdate} refreshMs={30_000}>{tickets => <section className="workspace-panel">
      <h2>{admin ? 'Requests' : 'My requests'}</h2>
      {!tickets.length ? <p>No support requests available.</p> : <ul className="notice-list support-tickets">
        {tickets.map(item => <li key={item.id}>
          <header className="notice-heading"><strong>{item.subject}</strong><Pill>{item.reply ? 'Answered' : 'Awaiting reply'}</Pill></header>
          <p className="muted">{admin && `${item.teacher} · `}{formatIndiaTime(item.createdAt)}</p>
          <p className="course-description">{item.body}</p>
          {item.reply && <div className="dashboard-live-event">
            <strong>Admin reply</strong>{item.repliedAt && <small> · {formatIndiaTime(item.repliedAt)}</small>}
            <p className="course-description">{item.reply}</p>
          </div>}
          {admin && !item.reply && <AuthForm label="Send reply" onSubmit={async fields => {
            await post(`${path}/${item.id}/reply`, { body: fields.get('reply') });
            location.reload();
          }}><label>Reply<textarea name="reply" maxLength={4000} required /></label></AuthForm>}
        </li>)}
      </ul>}
      <Paging previous={before !== '0' ? path : undefined}
        next={tickets.length === 24 ? `${path}?before=${tickets.at(-1)!.id}` : undefined} />
    </section>}</Load>
  </>;
}
