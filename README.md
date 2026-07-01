# NoteMark

NoteMark is a lightweight desktop note-taking app built with Electron, React, and TypeScript. It focuses on a simple Markdown writing experience, local-first storage, auto-save, and a secure Electron architecture.

This project is also used as a portfolio and study project for front-end architecture, desktop app security, testing, observability, and product-minded engineering.

## Product Vision

NoteMark is designed for users who want a focused local note-taking experience without account setup or cloud dependency. Notes are stored as Markdown files on disk, making the data portable and easy to inspect.

The long-term goal is to evolve it into a polished desktop notes app with strong engineering practices: typed IPC, filesystem hardening, automated smoke tests, observability, and future AI-assisted writing workflows.

## Features

NoteMark is intentionally scoped as a portfolio-grade desktop app: small enough to understand end to end, but complete enough to demonstrate real engineering decisions.

- **Local-first Markdown notes**: notes are stored as portable `.md` files on disk.
- **Auto-save editing flow**: note changes are throttled and persisted without manual save steps.
- **Markdown preview**: users can switch between editing and rendered preview mode.
- **Full-text search**: search runs across note titles and Markdown content.
- **Tags and filtering**: tags are saved as frontmatter metadata and can be combined with text search.
- **Safe Electron boundaries**: filesystem operations stay in the main process behind typed IPC.
- **Native desktop interactions**: note creation and deletion use Electron dialogs.
- **Automated E2E coverage**: Playwright validates core desktop workflows against the built app.
- **Observability-ready setup**: Sentry is wired for main and renderer processes, disabled unless a DSN is provided.

## Architecture Highlights

- **Electron process separation**: main owns app lifecycle, IPC handlers, native dialogs, and filesystem access.
- **Preload bridge**: renderer capabilities are exposed through a narrow `window.context` API using `contextBridge`.
- **Typed IPC contracts**: shared TypeScript types keep main, preload, and renderer aligned.
- **Filesystem hardening**: note titles, content, paths, search input, and tags are validated before disk access.
- **Local metadata model**: tags are stored in Markdown frontmatter, while note content remains portable.
- **Renderer-only product UI**: search controls, tag filters, Markdown preview, and empty states stay in React.
- **Test isolation**: Playwright uses `NOTEMARK_HOME` so tests never touch the user's real notes directory.

## Tech Stack

- **Electron**: desktop runtime, native windows, dialogs, IPC, and filesystem boundary.
- **React**: renderer UI and product workflows.
- **TypeScript**: shared contracts across main, preload, renderer, and tests.
- **electron-vite / Vite**: development and production builds for Electron.
- **Tailwind CSS**: compact design system and application styling.
- **Jotai**: lightweight renderer state for notes, selection, and actions.
- **MDXEditor**: Markdown editing experience.
- **react-markdown**: safe Markdown preview rendering without raw HTML.
- **Playwright**: E2E tests against the built Electron app.
- **Sentry Electron**: observability foundation for main and renderer errors.
- **electron-builder**: packaging foundation for desktop distribution.

## Getting Started

Use Node.js 24.x. The project declares this in `package.json`, `.nvmrc`, and `.node-version` so local builds and Vercel deploys use the same runtime family.

Install dependencies:

```bash
npm install
```

On Windows PowerShell, if running `npm` is blocked by the local execution policy, use:

```bash
npm.cmd install
```

Start the app in development mode:

```bash
npm run dev
```

On Windows PowerShell:

```bash
npm.cmd run dev
```

## Scripts

- `npm run dev`: starts the Electron app in development mode.
- `npm run start`: previews the built app.
- `npm run typecheck`: checks TypeScript for main, preload, shared, and renderer code.
- `npm run lint`: checks code with ESLint.
- `npm run lint:fix`: fixes ESLint issues when possible.
- `npm run format:check`: checks formatting with Prettier.
- `npm run format:write`: formats files with Prettier.
- `npm run build`: runs typecheck and creates a production build.
- `npm run test:e2e`: builds the app and runs Playwright smoke tests.
- `npm run test:e2e:headed`: runs Playwright smoke tests in headed mode.
- `npm run demo:record`: builds the app and records a separate Playwright-driven product demo.

## Project Structure

```text
src/
  main/       Electron main process, window creation, IPC handlers, filesystem access
  preload/    Secure bridge between Electron and the renderer
  renderer/   React application, components, hooks, store, styles
  shared/     Shared types and constants
tests/
  e2e/        Playwright smoke tests
resources/   Static resources bundled with the app
docs/         Architecture notes
```

## Architecture Summary

NoteMark follows the standard Electron process model:

- **Main process**: owns the native app lifecycle, BrowserWindow setup, IPC handlers, and filesystem operations.
- **Preload process**: exposes a small typed API to the renderer through `contextBridge`.
- **Renderer process**: runs the React UI, editor, note list, and state management.
- **Shared layer**: keeps common types and constants used across processes.

More details are available in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Security Notes

The app uses Electron security defaults that reduce renderer privileges:

- `contextIsolation: true`
- `sandbox: true`
- no direct filesystem access from the renderer
- IPC exposed only through the preload bridge

Filesystem operations are hardened in the main process:

- note titles are validated at runtime
- path traversal is blocked
- file paths are resolved with `path.resolve`/`path.join`
- note files must stay inside the configured notes directory
- write operations validate content type

Tests can isolate note storage by setting `NOTEMARK_HOME`, avoiding writes to the real user notes directory.

## Auto-save

The editor uses throttled auto-save to avoid writing on every keystroke. The save flow captures the selected note title at the time of the change and saves by explicit title, which avoids writing old content into a newly selected note.

The hook also cancels pending throttled saves on cleanup and performs an explicit save on blur.

## Search

Search is local and runs through the same Electron security boundary as the rest of the note filesystem access.

- The renderer debounces the search query before calling the preload API.
- The preload exposes `window.context.searchNotes(query)`.
- The main process validates the query, reads only safe Markdown files from the notes directory, and returns note metadata plus an optional excerpt.
- Internal filesystem paths are never returned to the renderer.
- Search does not use persistent indexing yet; notes are read from disk on demand.

## Tags

Tags are stored in a small frontmatter block at the beginning of each Markdown file:

```markdown
---
tags: [work, study]
---
```

The main process parses and writes this metadata. The renderer receives only note metadata and note content through the existing preload API.

Tag names are normalized to lowercase, trimmed, deduplicated, and validated before being written. Notes without frontmatter continue to work as regular Markdown notes.

## Markdown Preview

The editor can switch between editing and preview mode for the current note. Preview rendering runs in the renderer with `react-markdown` and does not move filesystem access out of the main process.

Raw HTML is not enabled in the preview renderer, and links are limited to safe protocols before they are opened from the preview.

## Testing

The project uses a small quality gate that is easy to run locally and useful for CI:

- `npm run typecheck`: validates TypeScript across main, preload, shared, renderer, and tests.
- `npm run lint`: checks code quality with ESLint.
- `npm run format:check`: verifies Prettier formatting without rewriting files.
- `npm run test:e2e`: builds the Electron app and runs Playwright tests against the built desktop entrypoint.

The Playwright E2E suite covers the core persistence flow:

- open the built Electron app
- use a temporary notes directory through `NOTEMARK_HOME`
- prepare a Markdown note
- select the note in the UI
- edit content
- wait for auto-save
- reload the app
- validate persisted content

It also covers:

- local search by title and content
- selecting a search result and loading the matching note in the editor
- switching between Markdown edit and preview modes
- adding tags and removing tags
- filtering by tag
- combining tag filtering with text search

Creation and deletion through native dialogs are not covered yet because native OS dialogs are less stable to automate through Playwright.

## Demo Recording

Run the product demo automation with:

```bash
npm run demo:record
```

On Windows PowerShell:

```bash
npm.cmd run demo:record
```

The demo opens the built Electron app, creates a fresh note through the real UI with a test-controlled save dialog result, writes Markdown content, switches to preview, adds a tag, filters by tag, searches note content, and opens the Command Palette.

Playwright records the Electron window to:

```text
test-results/demo-video/
```

The Playwright run also attaches the generated `.webm` file to the demo test result under `test-results/demo/`.

## Deployment Notes

Vercel should use Node.js 24.x for this project. The repository includes:

- `package.json` `engines.node`: `24.x`
- `.nvmrc`: `24`
- `.node-version`: `24`

If Vercel still reports Node.js 18.x, update the project manually in the Vercel dashboard: **Project Settings -> General -> Node.js Version -> 24.x**, then redeploy.

## Observability

Sentry is integrated in both the main and renderer processes, but it is disabled by default unless a DSN is provided.

- Main process uses `SENTRY_DSN`.
- Renderer process uses `VITE_SENTRY_DSN`.
- Development mode disables Sentry.
- `beforeSend` removes sensitive fields.
- Note content is not sent.
- Auto-save breadcrumbs include only note title and content length.
- React errors are captured through a simple Error Boundary.

Do not commit real DSN values or environment files containing secrets.

## Technical Decisions

- **npm as package manager**: keeps the project on a single lockfile with `package-lock.json`.
- **electron-vite**: provides a focused Electron + Vite development/build workflow.
- **Jotai for state**: keeps note list and selected note state lightweight.
- **Filesystem in main process**: keeps disk access out of the renderer.
- **Playwright smoke tests**: validates the real built Electron app instead of only testing isolated components.
- **Sentry no-op by default**: observability can be enabled without sending events during local development.

## Roadmap

Planned improvements:

- Design System foundations for buttons, sidebar items, editor states, and empty states.
- Better save status feedback: saving, saved, failed.
- Favorites.
- More robust E2E coverage for native note creation and deletion flows.
- Unit tests for filesystem validation.
- CI pipeline for typecheck, lint, format, build, and smoke tests.
- AI-assisted features:
  - generate note titles
  - summarize notes
  - suggest tags
  - rewrite selected text
  - find related notes
