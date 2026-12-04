import { expect, test } from '@playwright/test';
import { categories, challenges, courseTitle, languages, lessonsFor, projects } from '../src/data/catalog';

test('all existing language, course, lesson, challenge, and project pages open', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'A little progress, every day.' })).toBeVisible();
  await expect(page.locator('.sidebar')).toHaveCSS('position', 'fixed');
  for (const language of languages) {
    await page.evaluate(id => { location.hash = `/languages/${id}`; }, language.id);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Learn ${language.name}.`);
    await page.evaluate(id => { location.hash = `/courses/${id}`; }, language.id);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(courseTitle(language));
    for (const lesson of lessonsFor(language)) {
      await page.evaluate(path => { location.hash = path; }, `/courses/${language.id}/${lesson.id}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
    }
  }
  for (const challenge of challenges) {
    await page.evaluate(id => { location.hash = `/challenges/${id}`; }, challenge.id);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(challenge.title);
  }
  for (const project of projects) {
    await page.evaluate(id => { location.hash = `/projects/${id}`; }, project.id);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(project.name);
  }
  expect(errors).toEqual([]);
});

test('every learning path opens its filtered courses and filters can be combined', async ({ page }) => {
  await page.goto('/#/explore');
  for (const category of categories) {
    await page.locator('.category-card').filter({ has: page.getByRole('heading', { name: category.name, exact: true }) }).getByRole('link', { name: 'Explore this path' }).click();
    await expect(page.getByRole('combobox', { name: 'Course category' })).toHaveValue(category.name);
    await expect(page.locator('.course-card')).toHaveCount(category.languages.length);
    await page.getByRole('link', { name: 'Explore', exact: true }).click();
  }
  await page.goto('/#/courses?category=Frontend%20Development');
  await page.getByRole('combobox', { name: 'Course difficulty' }).selectOption('Intermediate');
  await expect(page.locator('.course-card')).toHaveCount(1);
  await expect(page.locator('.course-title')).toHaveText('TypeScript Essentials');
  await page.getByRole('textbox', { name: 'Filter courses' }).fill('no-such-course');
  await expect(page.getByRole('heading', { name: 'No courses match just yet' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.course-card')).toHaveCount(languages.length);
});

test('lesson completion, saved courses, and project steps survive refresh', async ({ page }) => {
  const language = languages.find(language => language.id === 'javascript')!;
  const lesson = lessonsFor(language)[0];
  await page.goto('/#/courses/javascript');
  await page.getByRole('button', { name: 'Save course', exact: true }).click();
  await page.getByRole('link', { name: 'Start learning', exact: true }).click();
  const complete = page.getByRole('button', { name: 'Complete lesson', exact: true });
  await expect(complete).toBeDisabled();
  await page.getByRole('radio').nth((lesson.answer + 1) % lesson.options.length).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.locator('.quiz-feedback')).toContainText('Not quite');
  await expect(complete).toBeDisabled();
  await page.getByRole('radio').nth(lesson.answer).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(complete).toBeDisabled();
  await page.getByRole('checkbox').check();
  await complete.click();
  await expect(page.getByRole('button', { name: 'Completed', exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Completed', exact: true })).toBeDisabled();
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('devspace-progress-v1')!));
  expect(progress.completed).toEqual([lesson.id]);
  expect(progress.saved).toEqual(['javascript']);
  expect(Object.values(progress.activity)).toEqual([1]);
  await page.goto('/#/projects/portfolio');
  await page.locator('.project-steps input').first().check();
  await page.reload();
  await expect(page.locator('.project-steps input').first()).toBeChecked();
  await expect(page.locator('.big-percentage')).toHaveText('20%');
  await page.goto('/#/learning');
  await expect(page.locator('.learning-stats .panel').first()).toContainText('1');
  await page.getByRole('button', { name: 'Saved courses', exact: true }).click();
  await expect(page.locator('.course-title')).toHaveText('JavaScript Fundamentals');
});

test('drafts save on a quick navigation, and challenge review persists', async ({ page }) => {
  await page.goto('/#/challenges/two-sum');
  const draft = 'function twoSum(nums, target) { return [0, 1]; }';
  await page.getByRole('textbox', { name: 'Draft JavaScript solution' }).fill(draft);
  // Leave in the same event loop, before the old 500ms debounce would have fired.
  await page.evaluate(() => { location.hash = '/projects'; });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Less watching. More building.');
  await page.goto('/#/challenges/two-sum');
  await expect(page.getByRole('textbox', { name: 'Draft JavaScript solution' })).toHaveValue(draft);
  await page.getByRole('button', { name: 'Reveal a hint' }).click();
  await expect(page.locator('.hint')).toHaveCount(1);
  const review = page.getByRole('button', { name: 'Mark practice reviewed' });
  await expect(review).toBeDisabled();
  await page.getByRole('button', { name: 'View reference solution' }).click();
  for (const check of await page.locator('.self-review input').all()) await check.check();
  await review.click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Practice reviewed', exact: true })).toBeDisabled();
  await expect(page.getByRole('textbox', { name: 'Draft JavaScript solution' })).toHaveValue(draft);
});

test('search, theme, settings, and unknown routes work', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Search DevSpace' }).fill('Two Sum');
  await page.locator('.search-result').filter({ hasText: 'Two Sum' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Two Sum');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Workspace settings', exact: true }).click();
  await page.getByRole('combobox', { name: 'Weekly lesson goal' }).selectOption('10');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Workspace settings', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Weekly lesson goal' })).toHaveValue('10');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.goto('/#/courses/not-a-course');
  await expect(page.getByRole('heading', { name: 'A little off the path.' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to your dashboard' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A little progress, every day.');
});

test('malformed saved data and unavailable storage do not crash the app', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('devspace-progress-v1', '{broken json');
    localStorage.setItem('devspace-theme', '"unexpected-theme"');
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.stat-card').first()).toContainText('0');
  await page.evaluate(() => localStorage.setItem('devspace-progress-v1', JSON.stringify({ completed: [2, 'javascript-0'], saved: false, projects: { portfolio: null }, minutes: -20 })));
  await page.reload();
  await expect(page.locator('.stat-card').first()).toContainText('1');
  await expect(page.locator('.stat-card').nth(1)).toContainText('0 min');
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage unavailable', 'QuotaExceededError'); };
  });
  await page.reload();
  await expect(page.locator('.storage-warning')).toBeVisible();
  await page.goto('/#/courses/javascript');
  await page.getByRole('button', { name: 'Save course', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

for (const width of [320, 390, 768, 1440]) {
  test(`workspace stays usable without horizontal overflow at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['dashboard', 'explore', 'languages', 'courses', 'courses/javascript', 'courses/javascript/javascript-0', 'challenges', 'challenges/two-sum', 'projects', 'projects/portfolio', 'learning']) {
      await page.goto(`/#/${route}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      expect(overflow, `Horizontal overflow on ${route} at ${width}px`).toBe(false);
      if (route === 'dashboard') await page.screenshot({ path: testInfo.outputPath('dashboard.png'), fullPage: true, animations: 'disabled' });
    }
    if (width < 760) {
      await expect(page.locator('.sidebar')).toBeHidden();
      await page.getByRole('button', { name: 'Open navigation' }).click();
      await page.getByRole('link', { name: 'Courses', exact: true }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good things take practice.');
      await expect(page.getByRole('button', { name: 'Open navigation' })).toHaveAttribute('aria-expanded', 'false');
    }
  });
}
