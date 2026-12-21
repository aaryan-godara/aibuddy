import { useCallback, useEffect, useState } from 'react';
import { get, post } from '../identity/api';

const notificationChange = 'ai-buddy-notification-read';
export const noticeUpdate = 'ai-buddy-notifications-changed';
type Toast = { id: number; label: string; target: string; detail?: string; courseTitle?: string; read: boolean };
type Snapshot = { unread: number; notices: Toast[] };

export function refreshNotificationBell() {
  window.dispatchEvent(new Event(notificationChange));
}

export function NotificationBell({ current }: { current: boolean }) {
  const [unread, setUnread] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => {
    setToasts(previous => previous.filter(notice => notice.id !== id));
  }, []);
  useEffect(() => {
    let request = 0;
    let mounted = true;
    async function refresh() {
      if (document.hidden) return;
      const snapshot = ++request;
      try {
        const status = await get<{ unread: boolean; count?: number }>('/notifications/unread');
        if (mounted && snapshot === request) {
          if (typeof status.count === 'number') setUnread(status.count);
          else if (typeof status.unread === 'boolean') setUnread(Number(status.unread));
        }
      } catch {
        // Keep the last known state during a temporary network outage.
      }
    }
    void refresh();
    let streaming = false;
    const fallback = () => { if (!streaming) void refresh(); };
    const timer = window.setInterval(fallback, 30_000);
    window.addEventListener(notificationChange, refresh);
    document.addEventListener('visibilitychange', fallback);
    const stream = new EventSource('/api/v1/notifications/events');
    let latest = 0;
    let initial = true;
    stream.addEventListener('notifications', (event: MessageEvent<string>) => {
      const data = JSON.parse(event.data) as Snapshot;
      streaming = true;
      request++;
      setUnread(data.unread);
      const arrivals = data.notices.filter(item => item.id > latest && !item.read);
      if (!initial && arrivals.length) setToasts(previous => [...arrivals, ...previous].slice(0, 3));
      latest = Math.max(latest, data.notices[0]?.id ?? 0);
      initial = false;
      window.dispatchEvent(new Event(noticeUpdate));
    });
    stream.onerror = () => { streaming = false; };
    return () => {
      mounted = false;
      window.clearInterval(timer);
      window.removeEventListener(notificationChange, refresh);
      document.removeEventListener('visibilitychange', fallback);
      stream.close();
    };
  }, []);

  return <><a href="/notifications" className="notification-bell" title={unread ? `${unread} unread notifications` : 'Notifications'}
    aria-label={unread ? `Notifications, unread updates (${unread})` : 'Notifications'}
    aria-current={current ? 'page' : undefined}>
    <span className="bell-icon" aria-hidden="true" />
    {unread > 0 && <span className="bell-dot notification-count" aria-label={`${unread} unread`}>
      {unread > 99 ? '99+' : unread}</span>}
  </a>
    <aside className="notification-toasts" aria-label="New notifications" aria-live="polite">
      {toasts.map(item => <NotificationToast key={item.id} item={item} onDismiss={dismiss} />)}
    </aside>
  </>;
}

function NotificationToast({ item, onDismiss }: { item: Toast; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timeout = window.setTimeout(() => onDismiss(item.id), 3000);
    return () => window.clearTimeout(timeout);
  }, [item.id, onDismiss]);
  const destination = new URL(item.target, location.origin);
  if (destination.pathname.endsWith('/messages')) destination.searchParams.set('from', 'notification');
  const href = destination.pathname + destination.search + destination.hash;
  function open(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void post(`/notifications/${item.id}/read`).catch(() => {
      // Leave the receipt unread if offline, but allow the user to open the destination.
    }).finally(() => location.assign(href));
  }
  return <div className="workspace-panel notification-toast">
    <a href={href} onClick={open}>{item.label}</a>
    <button type="button" className="button-outline" aria-label="Dismiss notification"
      onClick={() => onDismiss(item.id)}>×</button>
    {(item.detail || item.courseTitle) && <p>{(item.detail || item.courseTitle)?.slice(0, 240)}</p>}
    {item.target !== '/notifications' && <a href={href} onClick={open}>View update</a>}
  </div>;
}
