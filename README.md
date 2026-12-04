# DevSpace

A React and TypeScript learning workspace with 15 languages, guided courses,
6 coding challenges, and 8 project guides.

## Run locally

With Node.js 22 or newer installed:

```sh
npm ci
npm run dev
```

Open the local address Vite prints in the terminal. To build and preview the
production version:

```sh
npm run build
npm run preview
```

## What works

- Browse and search languages, courses, lessons, challenges, and projects.
- Open a learning path to filter courses by category, difficulty, and name.
- Complete lesson exercises and knowledge checks to track progress.
- Save courses, edit challenge drafts, and track project checklist steps.
- Switch between light and dark themes and set a weekly lesson goal.

Progress, drafts, and preferences stay in this browser's local storage. Use the
same browser and site address to return to your work. No account or server is
required. Lesson examples are read-only; challenge drafts are saved for practice
and self-review. Code execution happens in your own editor.

## Verify

```sh
npm test
```

This builds the production app and runs Playwright browser tests against it.
Local tests use an installed Google Chrome. GitHub Actions installs Chromium
and runs the same tests before deploying.

The tests cover every content page, learning-path filters, lesson completion,
saved courses, project progress, draft persistence, search, preferences, invalid
storage, and responsive layouts at 320, 390, 768, and 1440 pixels.

## Deploy

The existing GitHub Actions workflow builds, tests, and deploys `dist/` to
GitHub Pages when changes reach `main`. In the repository's Pages settings,
select **GitHub Actions** as the build source. Hash-based navigation and relative
asset paths support hosting beneath the repository's URL.
