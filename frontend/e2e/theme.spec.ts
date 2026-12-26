import { expect, test, type Locator } from '@playwright/test';

async function scrollThrough(panel: Locator, fraction: number) {
  await panel.evaluate((element, progress) => {
    const style = getComputedStyle(element);
    const track = element.parentElement!;
    const offset = style.position === 'sticky'
      ? track.getBoundingClientRect().top - parseFloat(style.top) + (track.clientHeight - element.clientHeight) * progress
      : element.getBoundingClientRect().top + element.clientHeight * progress - innerHeight / 2;
    window.scrollBy({ top: offset, behavior: 'instant' });
  }, fraction);
}

test('scrolling alone highlights tracks, learning paths, college levels and FAQ answers', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(width / 2, 400);
    const tracks = page.locator('.aud-panels');
    for (let step = 0; step < 3; step++) {
      await scrollThrough(tracks, (step + .5) / 3);
      await expect(tracks.locator('.deck-title').nth(step)).toHaveAttribute('aria-pressed', 'true');
    }
    const cards = page.locator('.landing-path-groups');
    for (const step of [0, 1, 2, 3, 2]) {
      await scrollThrough(cards, (step + .5) / 4);
      await expect(cards.locator('.landing-path-card').nth(step)).toHaveAttribute('data-highlighted', 'true');
      await expect(cards.locator('[data-highlighted=true]')).toHaveCount(1);
    }
    const pathways = page.locator('.path-panels');
    for (let step = 0; step < 12; step++) {
      await scrollThrough(pathways, (step + .5) / 12);
      const path = pathways.locator('article').nth(Math.floor(step / 3));
      await expect(path.locator('.deck-title')).toHaveAttribute('aria-pressed', 'true');
      await expect(path.locator('.path-levels button').nth(step % 3)).toHaveAttribute('aria-pressed', 'true');
      await expect(path.locator('.path-build')).toBeInViewport();
    }
    await expect(page.locator('.landing-questions details[open]')).toHaveCount(7);
  }
});

test('the five-week chart draws each series on scroll and supports manual selection', async ({ page }, info) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const panel = page.locator('.chart-panel');
  const number = panel.locator('.ridgeline-week strong');
  const points = panel.locator('svg g');
  for (const [width, height] of [[1440, 900], [1600, 1000], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: width === 1440 ? 'no-preference' : 'reduce' });
    for (const [step, name, start, end] of [
      [0, 'Lessons', '15%', '90%'], [1, 'Attendance', '50%', '100%'], [2, 'Quizzes', '35%', '85%'],
    ] as const) {
      await scrollThrough(panel, (step + .5) / 3);
      await expect(panel.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
      await expect(points.first()).toHaveText(start);
      if (width === 1440) await expect.poll(() => points.count()).toBeLessThan(5);
      await expect(points).toHaveCount(5);
      await expect(number).toHaveText(end);
      await expect(panel.locator('.ridgeline-week span')).toHaveText('Week 5 of 5');
      if (step === 1) await page.screenshot({ path: info.outputPath(`attendance-${width}.png`) });
    }
    await panel.getByRole('button', { name: 'Lessons' }).click();
    await expect(panel.getByRole('button', { name: 'Lessons' })).toHaveAttribute('aria-pressed', 'true');
    await scrollThrough(panel, .5);
    await expect(panel.getByRole('button', { name: 'Attendance' })).toHaveAttribute('aria-pressed', 'true');
  }
});

test('public and signed-in pages retain the fixed palette across system changes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ai-buddy-theme', 'light'));
  await page.route('**/api/v1/auth/me', route => route.fulfill({ json: {
    id: 7, name: 'Example Student', email: 'student@example.invalid', role: 'STUDENT', status: 'ACTIVE',
  } }));
  for (const path of ['/', '/courses', '/login', '/account/security']) {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 15, 20)');
      await expect(page.getByRole('button', { name: /switch to .* mode/i })).toHaveCount(0);
    }
  }
});

test('scrolling the feature tour swaps the centered image and text together without buttons', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', request => { if (request.method() === 'POST') writes.push(request.url()); });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[1440, 900], [1280, 720], [768, 1024], [390, 844], [360, 740]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: width < 760 ? 'reduce' : 'no-preference' });
    const track = page.locator('.tour-track');
    await expect(page.locator('#how-it-works').getByRole('button')).toHaveCount(0);
    const panel = page.locator('.tour-selection[aria-hidden=false]');
    for (const [fraction, title] of [
      [.1, 'Join a scheduled class.'],
      [.3, 'Replay a published recording.'],
      [.5, 'Ask AI Buddy.'],
      [.7, 'Start a conversation.'],
      [.9, 'Review your progress.'],
      [.1, 'Join a scheduled class.'],
    ] as const) {
      const pinnedTop = await track.evaluate((element, fraction) => {
        const sticky = element.firstElementChild as HTMLElement;
        const top = parseFloat(getComputedStyle(sticky).top);
        const travel = element.clientHeight - sticky.offsetHeight;
        window.scrollBy({ top: element.getBoundingClientRect().top - top + travel * fraction, behavior: 'instant' });
        return top;
      }, fraction);
      await expect(panel.getByRole('heading', { name: title })).toBeVisible();
      await expect.poll(() => panel.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await expect(panel).toHaveCSS('animation-name', width < 760 ? 'none' : 'tour-fade');
      await expect(panel.locator('img')).toHaveCSS('animation-name', width < 760 ? 'none' : 'tour-zoom');
      await expect(panel.locator('article')).toHaveCSS('animation-name', width < 760 ? 'none' : 'tour-rise');
      const sticky = (await page.locator('.tour-panel').boundingBox())!;
      expect(Math.abs(sticky.y - pinnedTop)).toBeLessThan(2);
      expect(sticky.y + sticky.height).toBeLessThanOrEqual(height);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  expect(writes).toEqual([]);
});
