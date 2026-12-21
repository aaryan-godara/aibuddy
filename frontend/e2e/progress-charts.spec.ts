import { expect, test } from '@playwright/test';

test('course charts display counts from the signed-in student’s progress response', async ({ page }, info) => {
  const course = '/student/courses/4';
  await page.route('**/api/v1/student/session', route => route.fulfill({ json: {
    id: 7, name: 'Example Student', role: 'STUDENT', status: 'ACTIVE', email: 'student@example.invalid',
  } }));
  await page.route(`**/api/v1${course}/progress`, route => route.fulfill({ json: {
    lessons: 5, completed: 3, quizzes: 2, quizzesSubmitted: 0, averageQuizPercent: null, assignments: 2, submittedAssignments: 1, averageAssignmentPercent: 62.5, present: 2, absent: 1,
  } }));
  for (const resource of ['quizzes', 'assignments']) {
    await page.route(`**/api/v1${course}/${resource}`, route => route.fulfill({ json: [] }));
  }
  for (const [width, height] of [[1600, 1000], [1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${course}/assessments`);
    const charts = page.locator('.progress-section');
    await expect(charts.getByRole('meter', { name: 'Lesson progress' })).toHaveAttribute('value', '3');
    await expect(charts.getByText('Not Attempted')).toBeVisible();
    await expect(charts.getByRole('meter', { name: 'Quizzes attempted' })).toHaveAttribute('value', '0');
    await expect(charts.getByRole('meter', { name: 'Assignments attempted' })).toHaveAttribute('value', '1');
    await expect(charts.getByRole('meter', { name: 'Assignment average' })).toHaveAttribute('value', '62.5');
    await expect(charts.getByText('2 / 3 marked present')).toBeVisible();
    await expect(charts.locator('img')).toHaveJSProperty('complete', true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath(`course-progress-${width}x${height}.png`) });
  }
});

test('student scores distinguish zero grades, unattempted work and pending evaluation', async ({ page }) => {
  const base = '/student/courses/4';
  await page.route('**/api/v1/**', route => route.fulfill({ json: [] }));
  await page.route('**/api/v1/student/session', route => route.fulfill({ json: {
    id: 7, name: 'Example Student', role: 'STUDENT', status: 'ACTIVE', email: 'student@example.invalid',
  } }));
  await page.route('**/api/v1' + base + '/progress', route => route.fulfill({ json: {
    lessons: 0, completed: 0, quizzes: 2, quizzesSubmitted: 1, averageQuizPercent: 0, assignments: 2,
    submittedAssignments: 1, averageAssignmentPercent: null, present: 0, absent: 0, unmarked: 3,
  } }));
  await page.route('**/api/v1' + base + '/quizzes', route => route.fulfill({ json: [
    { id: 1, title: 'First quiz', durationMinutes: 5, bestPercent: 0 },
    { id: 2, title: 'Second quiz', durationMinutes: 5, bestPercent: null },
  ] }));
  await page.route('**/api/v1' + base + '/assignments', route => route.fulfill({ json: [
    { id: 3, title: 'First task', kind: 'ASSIGNMENT', published: true, maxMarks: 20, submitted: true },
    { id: 4, title: 'Second task', kind: 'ASSIGNMENT', published: true, maxMarks: 20, submitted: false },
  ] }));
  await page.goto(base + '/assessments');
  const charts = page.locator('.progress-section');
  await expect(charts.getByRole('meter', { name: 'Quiz average' })).toHaveAttribute('value', '0');
  await expect(charts).toContainText('Pending Evaluation');
  await expect(charts).toContainText('Unmarked: 3');
  await expect(page.locator('#quizzes')).toContainText('Best score: 0%');
  await expect(page.locator('#quizzes')).toContainText('Not Attempted');
  await expect(page.locator('#assignments article').first()).toContainText('Pending Evaluation');
  await expect(page.locator('#assignments article').last()).toContainText('Not Submitted');
});
