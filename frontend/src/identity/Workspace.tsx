import { changePage } from '../motion';
import { Fragment, useEffect, useState } from 'react';
import { AuthForm, confirmedPassword, EmailField, NameField, PasswordFields } from './AuthForm';
import { ApiError, get, homeFor, post } from './api';
import type { Profile, Role } from './api';
import { IdentityLayout } from './IdentityPages';
import { WorkspaceShell } from '../courses/WorkspaceShell';
import { DashboardPage } from '../courses/Dashboards';
import { CourseRoute } from '../courses/CoursePages';
import { PageHeading } from '../courses/course-ui';
import { Notifications } from '../courses/CommunityPages';
import { AdminMaintenance, MaintenanceHistory } from '../courses/MaintenancePages';
import { ProfilePage } from './ProfilePage';
import { AccountStatusFilter, accountStatus } from '../courses/AdminAccounts';
import { AdministratorDirectory } from './AdministratorDirectory';
import { ActivationReminder } from './ActivationReminder';

function requiredRole(path: string): Role | undefined {
  if (/^\/student(?:\/|$)/.test(path)) return 'STUDENT';
  if (/^\/teacher(?:\/|$)/.test(path)) return 'TEACHER';
  if (/^\/admin(?:\/|$)/.test(path)) return 'ADMIN';
}

export function Workspace({ path: initialPath }: { path: string }) {
  const [route, setRoute] = useState(initialPath + location.search);
  const path = route.split('?')[0];
  const role = requiredRole(path);
  const [profile, setProfile] = useState<Profile>();
  const [failure, setFailure] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [displaced, setDisplaced] = useState(() => sessionStorage.getItem('ai-buddy-displaced-device'));
  const signedIn = !!profile;
  const profileId = profile?.id;

  useEffect(() => {
    if (!signedIn || !role) return;
    function navigate(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute('download')) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || requiredRole(url.pathname) !== role || url.hash || url.href === location.href) return;
      event.preventDefault();
      const changed = url.pathname !== location.pathname;
      history.pushState({ ridgeIndex: (history.state?.ridgeIndex ?? 0) + 1 }, '', url);
      index = history.state.ridgeIndex;
      changePage(() => setRoute(url.pathname + url.search), changed);
      document.querySelector<HTMLElement>('#workspace-main')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    let index = history.state?.ridgeIndex ?? 0;
    const restore = () => {
      const next = history.state?.ridgeIndex ?? 0;
      changePage(() => setRoute(location.pathname + location.search), location.pathname !== path, next < index);
      index = next;
    };
    document.addEventListener('click', navigate);
    window.addEventListener('popstate', restore);
    return () => {
      document.removeEventListener('click', navigate);
      window.removeEventListener('popstate', restore);
    };
  }, [signedIn, role, path]);

  useEffect(() => {
    let current = true;
    const endpoint = role ? `/${role.toLowerCase()}/session` : '/auth/me';
    void get<Profile>(endpoint).then((data) => {
      if (current) setProfile(data);
    }).catch((error: unknown) => {
      if (!current) return;
      if (error instanceof ApiError && error.status === 401) {
        const destination = /^\/(student|teacher|admin)\/?$/.test(location.pathname) ? '/login'
          : `/login?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`;
        location.replace(destination);
      }
      else setFailure(error instanceof ApiError && error.status === 403 ? 'forbidden' : 'unavailable');
    });
    return () => { current = false; };
  }, [role, attempt]);

  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    function checkSession() {
      if (document.hidden) return;
      void get<Profile>(role ? `/${role.toLowerCase()}/session` : '/auth/me').then(current => {
        if (active && current.id !== profileId) location.reload();
      }).catch((error: unknown) => {
        if (active && error instanceof ApiError && error.status === 401) location.replace('/login?session=ended');
        if (active && error instanceof ApiError && error.status === 403) setFailure('forbidden');
      });
    }
    const interval = window.setInterval(checkSession, 60_000);
    window.addEventListener('focus', checkSession);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', checkSession);
    };
  }, [role, signedIn, profileId]);

  useEffect(() => {
    if (!signedIn || !displaced) return;
    sessionStorage.removeItem('ai-buddy-displaced-device');
    const timer = window.setTimeout(() => setDisplaced(null), 6500);
    return () => window.clearTimeout(timer);
  }, [signedIn, displaced]);

  if (failure) return <IdentityLayout title={failure === 'forbidden' ? 'Access unavailable' : 'Service unavailable'}
    intro={failure === 'forbidden' ? 'Your account does not have access to this workspace.'
      : 'Try again when the service is available.'} centered>
    {failure === 'forbidden' ? <a href="/">Return to AI Buddy</a> : <button type="button" onClick={() => {
      setFailure('');
      setAttempt((value) => value + 1);
    }}>Try again</button>}
  </IdentityLayout>;

  if (!profile) return <IdentityLayout title="Checking access" intro="Loading your workspace…" centered>
    <span role="status">Checking your session.</span>
  </IdentityLayout>;

  return <WorkspaceShell profile={profile} path={path}>
    <Fragment key={route}>
    {path === '/notifications' ? <Notifications />
      : path === '/maintenance' ? <MaintenanceHistory />
      : path === '/admin/maintenance' ? <AdminMaintenance />
      : path === '/account/profile' ? <ProfilePage profile={profile} onSaved={(name, hasPhoto) => {
        setProfile({ ...profile, name, hasPhoto, photoVersion: Date.now() });
      }} />
      : path === '/account/security' ? <AccountSecurity profile={profile} />
      : path === '/admin/administrators' ? <AdministratorDirectory />
      : path === '/admin/teachers/register' ? <TeacherInvitation />
      : path === '/admin/teachers' ? <TeacherDirectory />
        : path === homeFor(profile.role) ? <DashboardPage profile={profile} />
          : <CourseRoute path={path} profile={profile} />}
    </Fragment>
    {displaced && <div className="session-toast" role="status">
      Previous device ({displaced}) was signed out successfully.
      <button type="button" aria-label="Dismiss notification" onClick={() => setDisplaced(null)}>×</button>
    </div>}
  </WorkspaceShell>;
}

function AccountSecurity({ profile }: { profile: Profile }) {
  return <>
    <PageHeading title="Account security" description="Changing your password signs you out on all devices." />
    <div className="security-layout">
    <section className="workspace-panel edit-panel">
      <h2>Change password</h2>
      <AuthForm label="Update password" onSubmit={async (fields) => {
        await post('/auth/change-password', {
          currentPassword: fields.get('current'), newPassword: confirmedPassword(fields),
        });
        location.assign('/login');
      }}>
        <label>Current password<input name="current" type="password" autoComplete="current-password" required /></label>
        <PasswordFields firstLabel="New password" />
      </AuthForm>
    </section>
    <aside className="security-art"><span className="page-eyebrow">{profile.role}</span>{profile.name}</aside>
    </div>
  </>;
}

function TeacherInvitation() {
  return <>
    <PageHeading title="Register teacher" description="Send a one-time activation link." />
    <section className="workspace-panel edit-panel">
      <AuthForm label="Send invitation" onSubmit={async (fields) => {
        await post<Profile>('/admin/teachers', { name: fields.get('name'), email: fields.get('email') });
        return 'Invitation created. The teacher should check their email for the activation link.';
      }}><NameField /><EmailField newAddress /></AuthForm>
      <a className="return-link" href="/admin/teachers">Back to teachers</a>
    </section>
  </>;
}

function TeacherDirectory() {
  const query = (new URLSearchParams(location.search).get('q') ?? '').slice(0, 160);
  const [rows, setRows] = useState<Profile[]>();
  const [cursor, setCursor] = useState(0);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    void get<Profile[]>(`/admin/teachers?${new URLSearchParams({ afterId: String(cursor), q: query, status: accountStatus() })}`).then((teachers) => {
      if (current) setRows(teachers);
    }).catch((failure: unknown) => {
      if (!current) return;
      if (failure instanceof ApiError && failure.status === 401) location.replace('/login');
      else setError('Unable to load teachers.');
    });
    return () => { current = false; };
  }, [cursor, query, reload]);

  return <>
    <PageHeading title="Teachers" description="Manage teacher invitations and account access.">
      <a className="workspace-button" href="/admin/teachers/register">Register teacher</a>
      <a className="button-outline" href="/admin/teachers/assign-courses">Assign courses</a>
    </PageHeading>
    <form className="catalog-filter" action="/admin/teachers" role="search">
      <label>Search by teacher name or email<input name="q" type="search" maxLength={160} defaultValue={query} /></label>
      <AccountStatusFilter />
      <button type="submit">Search</button>
      {query && <a href="/admin/teachers">Clear</a>}
    </form>
    <section className="workspace-panel">
    {error ? <p role="alert">{error} <button type="button" onClick={() => {
      setError('');
      setRows(undefined);
      setReload((value) => value + 1);
    }}>Try again</button></p> : !rows ? <p role="status">Loading teachers…</p>
      : rows.length === 0 ? <p>No teachers found on this page.</p>
        : <ul className="teacher-list">{rows.map((teacher) => <li key={teacher.id}>
          <strong><a href={`/admin/teachers/${teacher.id}`}>{teacher.name}</a></strong>
          <p>{teacher.email} · {teacher.status === 'ACTIVE' ? 'Active' : teacher.status === 'DISABLED' ? 'Disabled' : 'Pending'}</p>
          {teacher.status === 'PENDING' && <div className="workspace-actions">
            <ActivationReminder accountPath={`/admin/teachers/${teacher.id}`} />
            <AuthForm label="Resend invitation" onSubmit={async () => {
              await post(`/admin/teachers/${teacher.id}/resend-invitation`);
              return 'A new invitation was requested.';
            }} />
          </div>}

        </li>)}</ul>}
    {rows?.length === 25 && <button type="button" onClick={() => {
      setCursor(rows[rows.length - 1].id);
      setRows(undefined);
    }}>Next page</button>}
    {cursor !== 0 && <button type="button" className="button-outline" onClick={() => {
      setCursor(0);
      setRows(undefined);
      setError('');
    }}>First page</button>}
    </section>
  </>;
}
