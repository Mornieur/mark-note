# NoteMark

NoteMark is a lightweight desktop note-taking app built with Electron, React, and TypeScript. It focuses on a simple Markdown writing experience, local-first storage, auto-save, and a secure Electron architecture.

This project is also used as a portfolio and study project for front-end architecture, desktop app security, testing, observability, and product-minded engineering.

## Product Vision

NoteMark is designed for users who want a focused local note-taking experience without account setup or cloud dependency. Notes are stored as Markdown files on disk, making the data portable and easy to inspect.

The long-term goal is to evolve it into a polished desktop notes app with strong engineering practices: typed IPC, filesystem hardening, automated smoke tests, observability, and future AI-assisted writing workflows.

## Features

- Local Markdown notes stored on disk.
- Welcome note created automatically on first run.
- Note list sorted by latest edit time.
- Local full-text search by note title and content.
- Tags stored as Markdown frontmatter metadata.
- Tag filtering that works together with text search.
- Markdown editing with auto-save.
- Markdown preview mode for the current note.
- Create and delete notes through native Electron dialogs.
- Hardened filesystem access for note read/write/delete operations.
- Playwright smoke test for the main editing and persistence flow.
- Basic Sentry integration for main and renderer processes, disabled by default without a DSN.

## Tech Stack

- Electron
- React
- TypeScript
- Vite and electron-vite
- Tailwind CSS
- Jotai
- MDXEditor
- Playwright
- Sentry Electron
- electron-builder

## Getting Started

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

The Playwright smoke test covers the core persistence flow:

- open the built Electron app
- use a temporary notes directory through `NOTEMARK_HOME`
- prepare a Markdown note
- select the note in the UI
- edit content
- wait for auto-save
- reload the app
- validate persisted content

The E2E suite also covers local search by title and content, including selecting a search result and loading the matching note in the editor.
It also covers adding tags, removing tags, filtering by tag, and combining tag filtering with text search.

Creation and deletion through native dialogs are not covered yet because native OS dialogs are less stable to automate through Playwright.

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
