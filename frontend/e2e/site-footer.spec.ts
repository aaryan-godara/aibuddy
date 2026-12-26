import { expect, test } from '@playwright/test';

test('policy and support links work from public, information and workspace pages', async ({ page }, info) => {
  await page.route('**/api/v1/auth/me', route => route.fulfill({ json: {
    id: 7, name: 'Example Student', role: 'STUDENT', status: 'ACTIVE', email: 'student@example.invalid',
  } }));
  await page.route('**/api/v1/notifications?*', route => route.fulfill({ json: [] }));
  const footer = page.getByRole('navigation', { name: 'Footer' });

  await page.goto('/login');
  await expect(page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: 'Courses' }))
    .not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  for (const [label, path] of [['Privacy Policy', '/privacy'], ['Terms and Conditions', '/terms']]) {
    await footer.getByRole('link', { name: label }).click();
    await expect(page.getByRole('heading', { name: label, level: 1 })).toBeVisible();
    await expect(footer.getByRole('link', { name: label })).toHaveAttribute('href', path);
    await expect(footer.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
  }

  for (const viewport of [{ width: 1600, height: 1000 }, { width: 1440, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const [path, heading, anchor] of [['/about', 'About Us', '#footer-about'], ['/contact', 'Contact Us', '#footer-contact']]) {
      await page.goto(path);
      await expect(page).toHaveURL(url => url.pathname === '/' && url.hash === anchor);
      const target = page.locator(anchor);
      await expect(target).toBeVisible();
      await expect(target.getByRole('heading', { name: heading, level: 2 })).toBeAttached();
      const partner = page.getByRole('contentinfo').getByRole('link', { name: /Innovation & Incubation Cell/ });
      await partner.scrollIntoViewIfNeeded();
      await expect(partner.locator('img')).toHaveCount(2);
      await expect.poll(() => partner.locator('img').evaluateAll(images =>
        images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    }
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
