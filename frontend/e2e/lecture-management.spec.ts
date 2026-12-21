import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function session(page: Page, role: string) {
  const profile = { id: 7, name: 'Fixture User', role: role.toUpperCase(), status: 'ACTIVE', email: 'test@example.invalid' };
  await page.route('**/api/v1/**', route => route.fulfill({ json: [] }));
  await page.route('**/api/v1/auth/me', route => route.fulfill({ json: profile }));
  await page.route('**/api/v1/' + role + '/session', route => route.fulfill({ json: profile }));
  await page.route('**/api/v1/auth/csrf', route => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } }));
}

for (const role of ['teacher', 'admin']) {
  test(role + ' checks conflicts before editing and can cancel a rescheduled lecture', async ({ page }) => {
    await session(page, role);
    const course = '/' + role + '/courses/8';
    const path = course + '/live/3';
    const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const lecture = { id: 3, title: 'Study session', description: 'Lecture notes', durationMinutes: 45,
      beginsAt: date + 'T04:30:00Z', status: 'SCHEDULED', joinConfigured: true, zoomConnected: false };
    const managed = { lecture, revision: 0, teacherId: 7, manualJoinUrl: 'https://meet.google.com/abc-defg-hij' };
    await page.route('**/api/v1' + course, route => route.fulfill({ json: { status: 'PUBLISHED' } }));
    await page.route('**/api/v1' + course + '/live/hosts', route => route.fulfill({ json: [{ id: 7, name: 'Host' }] }));
    await page.route('**/api/v1' + course + '/live/slots?*', route => {
      expect(new URL(route.request().url()).searchParams.get('exclude')).toBe('3');
      return route.fulfill({ json: [{ beginsAt: date + 'T06:30:00Z', durationMinutes: 60 }] });
    });
    await page.route('**/api/v1' + path + '**', route => {
      const request = route.request();
      if (request.method() === 'GET') return route.fulfill({ json: managed });
      expect(new URL(request.url()).searchParams.get('revision')).toBe(String(managed.revision));
      if (request.method() === 'PUT') {
        const body = request.postDataJSON();
        const draft = role === 'teacher' ? body : body.lecture;
        expect(draft.beginsAt).toBe(date + 'T08:30:00.000Z');
        Object.assign(lecture, draft);
      } else {
        expect(request.method()).toBe('DELETE');
        lecture.status = 'CANCELLED';
      }
      managed.revision++;
      return route.fulfill({ status: 204 });
    });
    await page.goto(path);
    await page.getByText('Edit or reschedule lecture').click();
    await page.getByLabel('Title', { exact: true }).fill('Updated session');
    await page.getByLabel('Start time (IST)').fill(date + 'T13:59');
    await page.getByRole('button', { name: 'Save lecture changes' }).click();
    await expect(page.getByRole('alert')).toContainText('at least one hour');
    expect(managed.revision).toBe(0);
    await page.getByLabel('Start time (IST)').fill(date + 'T14:00');
    await page.getByRole('button', { name: 'Save lecture changes' }).click();
    await expect(page.getByRole('heading', { name: 'Updated session' })).toBeVisible();
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Cancel lecture' }).click();
    await expect(page.getByText('cancelled', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel lecture' })).toHaveCount(0);
  });

  test(role + ' opens the specific support ticket and acknowledges its notice', async ({ page }) => {
    await session(page, role);
    const target = '/' + role + '/support?ticket=103';
    const createdAt = new Date().toISOString();
    await page.route('**/api/v1/notifications?*', route => route.fulfill({ json: [
      { id: 55, label: 'Support update', target, createdAt, read: false },
    ] }));
    let read = false;
    await page.route('**/api/v1/notifications/55/read', route => {
      read = true;
      return route.fulfill({ status: 204 });
    });
    await page.route('**/api/v1' + target, route => route.fulfill({ json: [
      { id: 103, teacher: 'Teacher', subject: 'Course question', body: 'Private message', reply: 'Private answer', createdAt },
    ] }));
    await page.goto('/notifications');
    await page.getByRole('link', { name: 'Support update' }).click();
    await expect(page.getByText('Private answer')).toBeVisible();
    await expect(page.getByText('Private message')).toBeVisible();
    expect(read).toBe(true);
  });
}

test('a cancelled student lecture has no join or management controls', async ({ page }) => {
  await session(page, 'student');
  const path = '/student/courses/8/live/3';
  await page.route('**/api/v1' + path, route => route.fulfill({ json: {
    id: 3, title: 'Study session', beginsAt: new Date().toISOString(), durationMinutes: 45,
    description: 'Schedule detail', joinConfigured: true, status: 'CANCELLED',
  } }));
  await page.goto(path);
  await expect(page.getByText('cancelled', { exact: true })).toBeVisible();
  await expect(page.getByText('Schedule detail')).toBeVisible();
  await expect(page.getByRole('button', { name: /meeting link|cancel lecture/i })).toHaveCount(0);
});
