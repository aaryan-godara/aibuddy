import { expect, test } from '@playwright/test';

test('policy and support links work from public, information and workspace pages', async ({ page }, info) => {
  await page.route('**/api/v1/auth/me', route => route.fulfill({ json: {
    id: 7, name: 'Example Student', role: 'STUDENT', status: 'ACTIVE', email: 'student@example.invalid',
  } }));
  await page.route('**/api/v1/notifications?*', route => route.fulfill({ json: [] }));
  const footer = page.getByRole('navigation', { name: 'Footer' });

  await page.goto('/login');
  await expect(page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: 'Courses' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search courses' })).toBeVisible();
  for (const [label, path] of [['Privacy Policy', '/privacy'], ['Terms and Conditions', '/terms']]) {
    await footer.getByRole('link', { name: label }).click();
    await expect(page.getByRole('heading', { name: label, level: 1 })).toBeVisible();
    await expect(footer.getByRole('link', { name: label })).toHaveAttribute('href', path);
    await expect(footer.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
  }

  for (const viewport of [{ width: 1600, height: 1000 }, { width: 1440, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/about');
    await expect(page).toHaveURL(url => url.pathname === '/' && url.hash === '#footer-about');
    await expect(page.locator('#footer-about').getByRole('heading', { name: 'About Us', level: 2 })).toBeAttached();
    const partner = page.getByRole('contentinfo').getByRole('link', { name: /Innovation & Incubation Cell/ });
    await partner.scrollIntoViewIfNeeded();
    await expect(partner.locator('img')).toHaveCount(2);
    await expect.poll(() => partner.locator('img').evaluateAll(images =>
      images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);

    const contactLink = page.getByRole('navigation', { name: 'Public navigation' }).getByRole('link', { name: 'Contact', exact: true });
    await contactLink.click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(contactLink).toHaveAttribute('aria-current', 'page');
    const contact = page.getByRole('main');
    await expect(contact.getByRole('heading', { name: /^Contact us/i })).toBeVisible();
    const draft = contact.getByRole('form', { name: 'Email AI Buddy' });
    await expect(draft.getByLabel('Your email')).toHaveAttribute('type', 'email');
    await expect(draft.getByLabel('Subject')).toHaveAttribute('required', '');
    await expect(draft.getByLabel('Message')).toHaveAttribute('required', '');
    await expect(draft.getByRole('button', { name: 'Open email draft' })).toBeVisible();
    await expect(contact.getByRole('link', { name: /admin@myaibuddy.in/ })).toHaveAttribute('href', 'mailto:admin@myaibuddy.in');
    await expect(contact.getByRole('link', { name: /88278 52240/ })).toHaveAttribute('href', 'tel:+918827852240');
    await expect(contact.getByRole('link', { name: /lms.myaibuddy.in/ })).toHaveAttribute('href', 'https://lms.myaibuddy.in');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await page.goto('/notifications');
    await expect(page.getByRole('heading', { name: 'No notifications yet' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'School courses' })).toHaveAttribute('href', '/courses?audience=SCHOOL');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({ path: info.outputPath(`workspace-footer-${viewport.width}x${viewport.height}.png`), fullPage: true });
  }

  await page.goto('/certificates/verify');
  await expect(page.getByRole('heading', { name: 'Certificate verification' })).toBeVisible();
  await expect(page.getByText('Open the QR code printed on your certificate.')).toBeVisible();
  await page.screenshot({ path: info.outputPath('certificate-verification-narrow.png'), fullPage: true });
});
