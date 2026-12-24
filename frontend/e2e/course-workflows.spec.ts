import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const teacher = { id: 15, name: 'Example teacher', email: 'teacher@example.invalid', role: 'TEACHER', status: 'ACTIVE' };
const courses = [
  { id: 8, title: 'Computer Networks', code: 'CN', cover: 'CODE', category: 'Technical', status: 'PUBLISHED' },
  { id: 7, title: 'Database', code: 'DB', cover: 'DATABASE', category: 'Technical', status: 'PUBLISHED' },
];

async function teacherSession(page: Page) {
  await page.route('**/api/v1/teacher/session', route => route.fulfill({ json: teacher }));
  await page.route('**/api/v1/auth/csrf', route => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } }));
}

test('the teacher carousel rotates, swipes, and the course artwork opens its card', async ({ page }) => {
  await teacherSession(page);
  await page.clock.install();
  await page.route(url => url.pathname === '/api/v1/teacher/dashboard', route => route.fulfill({ json: {
    courses: 2, students: 0, lecturesToday: 0, recentCourses: courses.slice(0, 1), studentMetrics: null,
  } }));
  await page.route(/\/api\/v1\/teacher\/courses(?:\?.*)?$/, route => route.fulfill({ json: courses }));
  await page.route('**/api/v1/teacher/courses/8', route => route.fulfill({ json: courses[0] }));
  await page.goto('/teacher');
  const carousel = page.getByRole('region', { name: 'Assigned course carousel' });
  await expect(carousel.getByRole('heading')).toHaveText('Computer Networks');
  await expect(carousel.getByRole('button', { name: 'Next course' })).toBeVisible();
  await page.clock.runFor(1050);
  await expect(carousel.getByRole('heading')).toHaveText('Database');
  await carousel.locator('.dashboard-hero').evaluate(element => {
    const gesture = (type: 'touchstart' | 'touchend', x: number) => {
      const touch = new Touch({ identifier: 1, target: element, clientX: x, clientY: 70 });
      element.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === 'touchstart' ? [touch] : [],
        changedTouches: [touch] }));
    };
    gesture('touchstart', 120);
    gesture('touchend', 40);
  });
  await expect(carousel.getByRole('heading')).toHaveText('Computer Networks');
  await page.goto('/teacher/courses');
  await page.locator('.course-card').filter({ hasText: 'Computer Networks' }).click({ position: { x: 20, y: 25 } });
  await expect(page).toHaveURL(/\/teacher\/courses\/8$/);
});

test('attendance cards open the lecture, and manual marks go to the existing review', async ({ page }) => {
  await teacherSession(page);
  const base = '/teacher/courses/8/live/4/attendance';
  const roster = [{ studentId: 17, name: 'Example Student', status: 'UNMARKED' }];
  await page.route('**/api/v1/teacher/attendance/lectures', route => route.fulfill({ json: [{
    id: 4, courseId: 8, courseTitle: courses[0].title, title: 'Network lecture',
    beginsAt: '2026-12-12T08:00:00Z', durationMinutes: 60, status: 'SCHEDULED',
  }] }));
  await page.route('**/api/v1/teacher/courses', route => route.fulfill({ json: courses }));
  await page.route(`**/api/v1${base}`, route => route.fulfill({ json: roster }));
  await page.route(`**/api/v1${base}/manual?*`, route => route.fulfill({ json: roster }));
  const preview = { id: 100, version: 0, state: 'REVIEW', rows: [
    { row: 1, identifier: '17', studentId: 17, previous: null, proposed: 'PRESENT', resolution: 'MATCHED', issue: null },
  ] };
  await page.route(`**/api/v1${base}/manual`, route => {
    expect(route.request().postDataJSON()).toEqual({ marks: [{ studentId: 17, status: 'PRESENT' }] });
    return route.fulfill({ json: preview });
  });
  await page.route(`**/api/v1${base}/imports/100`, route => route.fulfill({ json: preview }));
  await page.goto('/teacher/attendance');
  await page.getByRole('link', { name: /Network lecture/ }).click({ position: { x: 10, y: 10 } });
  await expect(page.getByRole('heading', { name: 'Published attendance' })).toBeVisible();
  await page.getByRole('combobox', { name: /^Mark for Example Student/ }).selectOption('PRESENT');
  await page.getByRole('button', { name: 'Review selected marks' }).click();
  await expect(page.getByRole('heading', { name: 'Review attendance changes' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publish attendance' })).toBeVisible();
});

test('the student Continue learning banner rotates every two seconds and supports manual navigation', async ({ page }) => {
  await page.clock.install();
  await page.route('**/api/v1/student/session', route => route.fulfill({ json: { ...teacher, role: 'STUDENT' } }));
  await page.route('**/api/v1/student/dashboard', route => route.fulfill({ json: {
    courses: courses.length, recentCourses: courses, studentMetrics: null,
  } }));
  await page.route('**/api/v1/student/courses?before=0', route => route.fulfill({ json: courses }));
  await page.route('**/api/v1/student/courses/*/progress', route => route.fulfill({ json: {
    lessons: 1, completed: 0, quizzes: 0, quizzesSubmitted: 0, present: 0, absent: 0,
  } }));
  await page.goto('/student');
  const banner = page.getByRole('region', { name: 'Continue learning carousel' });
  await expect(page.getByRole('meter', { name: 'Lesson progress' })).toBeVisible();
  await expect(banner.getByRole('heading')).toHaveText('Computer Networks');
  await page.clock.runFor(2050);
  await expect(banner.getByRole('heading')).toHaveText('Database');
  await banner.getByRole('button', { name: 'Previous course' }).click();
  await expect(banner.getByRole('link', { name: 'Open course' })).toHaveAttribute('href', '/student/courses/8');
});

test('lesson creation offers video upload immediately and lecture scheduling requires a link', async ({ page }, info) => {
  await teacherSession(page);
  const lecture = { id: 4, courseId: 8, courseTitle: courses[0].title, title: 'Network lecture',
    beginsAt: '2026-12-12T08:00:00Z', durationMinutes: 60, status: 'SCHEDULED' };
  await page.route(url => url.pathname === '/api/v1/teacher/live/lectures', route => route.fulfill({ json: [lecture,
    ...[5, 6, 7].map(id => ({ ...lecture, id, title: `Network lecture ${id}` }))] }));
  await page.route('**/api/v1/teacher/courses/8/live/4/manage', route => route.fulfill({ json: { lecture, teacherId: 7, revision: 0 } }));
  await page.route(url => url.pathname === '/api/v1/teacher/courses', route => route.fulfill({ json: courses }));
  await page.route('**/api/v1/teacher/courses/8/live/4/recordings', route => route.fulfill({ json: [] }));
  await page.goto('/teacher/courses/8/lessons/new');
  await expect(page.getByLabel(/Video file/)).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/teacher/live');
  await expect(page.getByRole('option', { name: 'Computer Networks · CN' })).toBeAttached();
  await expect(page.getByLabel('Meeting link')).toHaveAttribute('required', '');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  const schedule = page.getByRole('list', { name: 'Scroll through your scheduled lectures' });
  await expect(schedule).toContainText('Computer Networks');
  expect(await schedule.evaluate(list => Math.round(list.clientHeight / list.firstElementChild!.getBoundingClientRect().height))).toBe(3);
  const scheduleBox = await schedule.boundingBox();
  const formBox = await page.getByLabel('Title', { exact: true }).boundingBox();
  expect(scheduleBox!.x).toBeGreaterThan(formBox!.x);
  await page.screenshot({ path: info.outputPath('schedule-1440x900.png') });
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.screenshot({ path: info.outputPath('schedule-1600x1000.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await schedule.focus();
  await schedule.press('End');
  await expect.poll(() => schedule.evaluate(list => list.scrollTop)).toBeGreaterThan(0);
  await schedule.getByRole('link', { name: /^Network lecture Computer Networks/ }).click();
  await expect(page).toHaveURL(/\/teacher\/courses\/8\/live\/4$/);
  await page.getByText('Upload or manage lecture video').click();
  await expect(page.getByRole('button', { name: 'Upload lecture video' })).toBeVisible();
});

test('course hub opens the lecture video folder directly and exposes attendance and assessments', async ({ page }) => {
  await teacherSession(page);
  await page.route('**/api/v1/teacher/courses/8', route => route.fulfill({ json: courses[0] }));
  await page.route(url => url.pathname === '/api/v1/teacher/courses/8/lessons', route => route.fulfill({ json: [] }));
  await page.route(url => url.pathname === '/api/v1/teacher/courses/8/lecture-videos', route => route.fulfill({ json: [
    { id: 15, title: 'Network lecture replay', status: 'PUBLISHED' },
  ] }));
  await page.route('**/api/v1/teacher/courses/8/live', route => route.fulfill({ json: [
    { id: 4, title: 'Network lecture', beginsAt: '2026-12-12T08:00:00Z', status: 'COMPLETED' },
  ] }));
  await page.route('**/api/v1/teacher/courses/8/live/4/recordings', route => {
    expect(route.request().postDataJSON()).toEqual({ title: 'Network lecture' });
    return route.fulfill({ json: { id: 16 } });
  });
  await page.route('**/api/v1/teacher/courses/8/lessons/16/uploads', route => {
    expect(route.request().postDataJSON()).toEqual({ contentType: 'video/mp4', size: 7 });
    return route.fulfill({ json: { id: 20, url: '/fixture-video-upload', contentType: 'video/mp4' } });
  });
  await page.route('**/fixture-video-upload', route => {
    expect(route.request().method()).toBe('PUT');
    return route.fulfill({ status: 200 });
  });
  let finishUpload!: () => void;
  const waitForProgress = new Promise<void>(resolve => { finishUpload = resolve; });
  await page.route('**/api/v1/teacher/courses/8/lessons/16/uploads/20/complete', async route => {
    await waitForProgress;
    await route.fulfill({ json: {} });
  });
  const recording = { id: 16, kind: 'RECORDING', title: 'Network lecture', version: 1 };
  let status = 'QUEUED';
  let processingPercent = 0;
  await page.route('**/api/v1/teacher/courses/8/lessons/16', route => route.fulfill({ json: {
    ...recording, status, processingPercent,
  } }));
  await page.goto('/teacher/courses/8');
  const tasks = page.getByRole('navigation', { name: 'Course tasks' });
  await expect(tasks.getByRole('link', { name: 'Attendance' })).toHaveAttribute('href', '/teacher/courses/8/live?view=attendance');
  await expect(tasks.getByRole('link', { name: 'Quizzes' })).toHaveAttribute('href', '/teacher/courses/8/assessments#quizzes');
  await tasks.getByRole('link', { name: 'Live lectures', exact: true }).click();
  await expect(page.getByRole('link', { name: /^Network lecture replay/ })).toHaveAttribute('href', '/teacher/courses/8/lessons/15');
  await expect(page.getByRole('link', { name: 'Manage recording: Network lecture replay' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Live lecture' }).selectOption('4');
  await page.getByLabel(/up to 2 GB/).setInputFiles({ name: 'recording.mp4', mimeType: 'video/mp4', buffer: Buffer.from('fixture') });
  await page.getByRole('button', { name: 'Upload recording' }).click();
  try {
    await expect(page.getByRole('progressbar', { name: 'Video upload progress' })).toHaveAttribute('value', '100');
    await expect(page.getByRole('button', { name: /Upload 100%/ })).toBeDisabled();
  } finally {
    finishUpload();
  }
  await expect(page).toHaveURL(/\/teacher\/courses\/8\/lessons\/16$/);
  await expect(page.getByRole('heading', { name: 'Edit recording' })).toBeVisible();
  await expect(page.getByText('Delete recording', { exact: true })).toBeVisible();
  const processing = page.getByRole('progressbar', { name: 'Video processing progress' });
  await expect(processing).toHaveAttribute('value', '0');
  status = 'PROCESSING';
  processingPercent = 57;
  await expect(processing).toHaveAttribute('value', '57', { timeout: 8000 });
  await expect(page.getByText('Processing video: 57%')).toBeVisible();
  status = 'READY';
  processingPercent = 100;
  await expect(page.getByRole('button', { name: 'Publish recording' })).toBeVisible({ timeout: 7000 });
  await expect(processing).toHaveCount(0);
});

test('teacher can set quiz points and switch a manual quiz to Google Forms', async ({ page }) => {
  await teacherSession(page);
  const base = '/teacher/courses/8';
  await page.route(`**/api/v1${base}/assignments`, route => route.fulfill({ json: [] }));
  await page.route(`**/api/v1${base}/quizzes`, route => route.fulfill({ json: [] }));
  await page.goto(`${base}/assessments#quizzes`);
  await page.getByText('Upload quiz or use Google Forms', { exact: true }).click();
  const quiz = page.locator('#quizzes');
  await quiz.getByRole('combobox', { name: 'Submission method' }).selectOption('forms');
  await expect(quiz.getByLabel('Google Forms responder link')).toBeVisible();
  await expect(quiz.getByLabel('Maximum marks')).toBeVisible();
  await page.getByRole('link', { name: 'Write quiz' }).click();
  await page.getByLabel('Points', { exact: true }).fill('5');
  await expect(page.getByLabel('Points', { exact: true })).toHaveValue('5');
});

test('the new login shows the displaced device and a revoked workspace returns to sign-in', async ({ page }) => {
  await teacherSession(page);
  await page.route('**/api/v1/courses/popular', route => route.fulfill({ json: courses }));
  await page.route('**/api/v1/auth/login', route => route.fulfill({ json: {
    ...teacher, displacedDevice: 'Chrome on Android',
  } }));
  await page.route(url => url.pathname === '/api/v1/teacher/dashboard', route => route.fulfill({ json: {
    courses: 0, students: 0, lecturesToday: 0, recentCourses: [], studentMetrics: null,
  } }));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Popular courses' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Learn AI. Create Impact', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Popular courses' })).toHaveCount(0);
  await page.getByLabel('Email address').fill(teacher.email);
  await page.getByLabel('Password', { exact: true }).fill('fixture-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Previous device (Chrome on Android) was signed out successfully.')).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss notification' }).click();
  await page.route('**/api/v1/teacher/session', route => route.fulfill({ status: 401 }));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page).toHaveURL(/\/login\?session=ended$/);
});

test('the landing page preserves custom thumbnails and searches the public catalog', async ({ page }, info) => {
  const featured = [{ ...courses[0], customThumbnail: true }, courses[1],
    { ...courses[0], id: 9, title: 'AI Fundamentals', cover: 'LEARNING' }];
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.route('**/api/v1/courses/popular', route => route.fulfill({ json: featured }));
  await page.route('**/api/v1/courses/8/thumbnail', route => route.fulfill({
    path: fileURLToPath(new URL('../src/assets/course-ml-reference.png', import.meta.url)),
    contentType: 'image/png',
  }));
  await page.route('**/api/v1/courses/8', route => route.fulfill({ json: featured[0] }));
  await page.route(url => url.pathname === '/api/v1/courses', route => {
    expect(new URL(route.request().url()).searchParams.get('q')).toBe('Computer Networks');
    return route.fulfill({ json: [featured[0]] });
  });
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Verify certificate' })).toHaveCount(0);
  const popular = page.getByRole('region', { name: 'Popular courses' });
  await expect(popular.getByRole('article')).toHaveCount(3);
  const thumbnail = popular.getByRole('article').first().locator('img');
  await expect(thumbnail).toHaveAttribute('src', '/api/v1/courses/8/thumbnail');
  await expect.poll(() => thumbnail.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  for (const [width, height] of [[1600, 1000], [1440, 900], [768, 1024], [390, 844]]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath(`landing-${width}x${height}.png`), fullPage: true });
  }
  await popular.getByRole('link', { name: 'Computer Networks' }).click();
  await expect(page).toHaveURL(/\/courses\/8$/);
  await expect(page.getByRole('link', { name: 'Verify certificate' })).toHaveCount(0);
  await page.goBack();
  await page.getByRole('searchbox', { name: 'Search courses' }).fill('Computer Networks');
  await page.getByRole('button', { name: 'Search courses' }).click();
  await expect(page).toHaveURL(/\/courses\?q=Computer\+Networks$/);
  await expect(page.getByRole('link', { name: 'Computer Networks' })).toBeVisible();
});

test('age pathways use the existing catalog filters and respect reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/api/v1/courses/popular', route => route.fulfill({ json: [] }));
  await page.route(url => url.pathname === '/api/v1/courses', route => route.fulfill({ json: [] }));
  await page.goto('/');
  await expect(page.locator('#landing-title')).toHaveCSS('animation-name', 'none');
  await page.getByRole('link', { name: 'Find your level' }).click();
  await expect(page).toHaveURL(/#learning-paths$/);
  const school = page.getByRole('region', { name: 'School', exact: true });
  const college = page.getByRole('region', { name: 'College', exact: true });
  await expect(school.getByRole('link')).toHaveCount(3);
  await expect(college.getByRole('link')).toHaveCount(1);
  await expect(college.getByRole('link', { name: 'College courses' })).toBeVisible();
  for (const [index, level] of ['BASIC', 'INTERMEDIATE', 'ADVANCED'].entries()) {
    const request = page.waitForRequest(urlRequest => {
      const url = new URL(urlRequest.url());
      return url.pathname === '/api/v1/courses' && url.searchParams.get('audience') === 'SCHOOL' &&
        url.searchParams.get('schoolLevel') === level;
    });
    await school.getByRole('link').nth(index).click();
    await request;
    await expect(page.getByRole('combobox', { name: 'School level' })).toHaveValue(level);
    await page.goBack();
  }
  const collegeRequest = page.waitForRequest(urlRequest => {
    const url = new URL(urlRequest.url());
    return url.pathname === '/api/v1/courses' && url.searchParams.get('audience') === 'COLLEGE' &&
      !url.searchParams.has('schoolLevel');
  });
  await college.getByRole('link', { name: 'College courses' }).click();
  await collegeRequest;
  await expect(page.getByRole('combobox', { name: 'Education' })).toHaveValue('COLLEGE');
  await expect(page.getByRole('combobox', { name: 'School level' })).toHaveCount(0);
});

test('the showcase exposes its partnership, interactive preview, FAQs and real support routes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/api/v1/courses/popular', route => route.fulfill({ json: [] }));
  await page.goto('/');
  const partner = page.getByRole('region', { name: 'AI Buddy × IIC, IIT Kharagpur' });
  await expect(partner.getByRole('img', { name: 'Innovation and Incubation Cell' })).toBeVisible();
  await expect(partner.getByRole('img', { name: 'IIT Kharagpur crest' })).toBeVisible();
  await page.getByRole('button', { name: 'Institutions' }).click();
  await expect(page.getByRole('link', { name: 'Contact and support' })).toHaveAttribute('href', '/contact');
  await page.getByRole('button', { name: 'Students' }).click();
  await expect(page.getByRole('region', { name: 'School', exact: true })).toBeVisible();
  const chart = page.getByRole('figure', { name: 'Five weeks of learning' });
  await expect(chart.getByText('Illustrative data, not actual student results.')).toBeVisible();
  await chart.getByRole('button', { name: 'Attendance' }).click();
  await expect(chart.getByRole('button', { name: 'Attendance' })).toHaveAttribute('aria-pressed', 'true');
  await expect(chart.getByRole('list', { name: 'Share of marked sessions attended each week' })).toContainText('Week 5: 100%');
  const faq = page.getByRole('region', { name: 'Before you begin' });
  const question = faq.getByText('What if I miss a live class?');
  await question.focus();
  await page.keyboard.press('Enter');
  await expect(faq.getByText('Look in your course workspace', { exact: false })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(faq.getByText('Look in your course workspace', { exact: false })).toBeHidden();
  const contact = page.getByRole('region', { name: 'Need a hand?' });
  await contact.getByRole('link', { name: 'Institution and account support', exact: false }).click();
  await expect(page.getByRole('heading', { name: 'Contact Us' })).toBeVisible();
  await expect(page).toHaveURL(/\/#footer-contact$/);
});

test('public enrollment opens sign-in and resumes that course afterwards', async ({ page }) => {
  const student = { ...teacher, role: 'STUDENT', email: 'student@example.invalid' };
  const course = { ...courses[0], description: 'Course details', enrollmentOpen: true, enrolled: false };
  let signedIn = false;
  await page.route('**/api/v1/courses/8', route => route.fulfill({ json: course }));
  await page.route('**/api/v1/auth/csrf', route => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } }));
  await page.route('**/api/v1/student/session', route => signedIn
    ? route.fulfill({ json: student }) : route.fulfill({ status: 401 }));
  await page.route('**/api/v1/auth/login', route => {
    signedIn = true;
    return route.fulfill({ json: student });
  });
  await page.goto('/courses/8');
  await page.getByRole('link', { name: 'Enroll now' }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByLabel('Email address').fill(student.email);
  await page.getByLabel('Password', { exact: true }).fill('fixture-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/student\/courses\/8\/enroll$/);
  await expect(page.getByRole('button', { name: 'Confirm enrollment' })).toBeVisible();
});
