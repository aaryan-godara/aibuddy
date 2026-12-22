import { expect, test } from '@playwright/test';

const owner = { id: 1, name: 'Example Owner', email: 'owner@example.invalid', role: 'ADMIN', status: 'ACTIVE' };
const pending = { id: 2, name: 'Pending Account', email: 'pending@example.invalid', status: 'PENDING' };
const active = { id: 3, name: 'Active Account', email: 'active@example.invalid', status: 'ACTIVE' };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/admin/session', route => route.fulfill({ json: owner }));
  await page.route('**/api/v1/auth/csrf', route => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } }));
  await page.route('**/api/v1/notifications/unread', route => route.fulfill({ json: { count: 0 } }));
  await page.route('**/api/v1/notifications/events', route => route.fulfill({ status: 204 }));
  await page.route('**/api/v1/maintenance', route => route.fulfill({ json: [] }));
  await page.route('**/api/v1/admin/administrators/*/profile', route => route.fulfill({ json: { phone: null, contactEmail: null } }));
});

test('teacher invitations show recipient-email copy and offer reminders only for pending accounts', async ({ page }) => {
  await page.route(url => url.pathname === '/api/v1/admin/teachers', route => route.request().method() === 'POST'
    ? route.fulfill({ status: 201, json: { ...pending, role: 'TEACHER' } })
    : route.fulfill({ json: [pending, active].map(account => ({ ...account, role: 'TEACHER' })) }));
  await page.route('**/api/v1/admin/teachers/2/activation-reminder', route => route.fulfill({ status: 202 }));
  await page.goto('/admin/teachers/register');
  await page.getByLabel('Full name').fill(pending.name);
  await page.getByLabel('Email address').fill(pending.email);
  await page.getByRole('button', { name: 'Send invitation' }).click();
  await expect(page.getByText('The teacher should check their email', { exact: false })).toBeVisible();
  await expect(page.getByText(/local inbox|when testing/i)).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to teachers' }).click();
  const reminder = page.getByRole('button', { name: 'Send activation reminder' });
  await expect(reminder).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Resend invitation' })).toBeVisible();
  await reminder.click();
  await expect(page.getByText('Activation reminder requested.')).toBeVisible();
});

test('the owner can remind a pending administrator without entering a new password', async ({ page }) => {
  await page.route('**/api/v1/admin/administrators?*', route => route.fulfill({ json: {
    ownerId: owner.id, canRemove: true,
    administrators: [owner, { ...pending, role: 'ADMIN' }, { ...active, role: 'ADMIN' }],
  } }));
  await page.route('**/api/v1/admin/administrators/2/activation-reminder', route => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postData()).toBeNull();
    return route.fulfill({ status: 202 });
  });
  await page.goto('/admin/administrators');
  const reminder = page.getByRole('button', { name: 'Send activation reminder' });
  await expect(reminder).toHaveCount(1);
  await reminder.click();
  await expect(page.getByText('Activation reminder requested.')).toBeVisible();
});
