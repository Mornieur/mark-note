# NoteMark Architecture

This document describes the current architecture of NoteMark and the main technical decisions behind it.

## Overview

NoteMark is an Electron desktop app with a React renderer. It stores notes as Markdown files on the local filesystem and keeps direct disk access inside the Electron main process.

The app is intentionally small, but it follows boundaries that are important for maintainability and Electron security:

- the renderer does not access Node.js or the filesystem directly
- the preload script exposes a narrow API
- the main process validates filesystem inputs before reading or writing files
- smoke tests run against the built Electron app

## Process Model

### Main Process

Location: `src/main`

Responsibilities:

- create the main `BrowserWindow`
- configure Electron security options
- register IPC handlers
- read, write, create, and delete note files
- initialize main-process observability

The main process owns the filesystem boundary. Renderer code requests note operations through IPC, and the main process decides whether those operations are valid.

### Preload Process

Location: `src/preload`

Responsibilities:

- expose the `window.context` API through `contextBridge`
- keep the renderer decoupled from direct Electron and Node.js APIs
- preserve `contextIsolation`

The exposed API is intentionally small:

- `getNotes`
- `readNote`
- `searchNotes`
- `writeNote`
- `writeNoteTags`
- `createNote`
- `deleteNote`

### Renderer Process

Location: `src/renderer`

Responsibilities:

- render the React UI
- manage UI state with Jotai
- display the note list
- display, add, remove, and filter note tags
- render and edit Markdown content
- render Markdown preview for the selected note
- schedule auto-save operations
- initialize renderer observability
- capture React rendering errors through an Error Boundary

The renderer treats persistence as an external capability exposed by the preload bridge.

### Shared Layer

Location: `src/shared`

Responsibilities:

- shared note models
- shared IPC function types
- app constants

This keeps the IPC contract typed across processes.

## Note Data Flow

### Listing Notes

1. The renderer loads `notesAtom`.
2. `window.context.getNotes()` calls the preload bridge.
3. The preload invokes the `getNotes` IPC handler.
4. The main process reads the notes directory.
5. Unsafe filenames are ignored.
6. The renderer receives note metadata sorted by last edit time.

### Reading A Note

1. The selected note title changes in the renderer.
2. `selectedNoteAtom` calls `window.context.readNote(title)`.
3. The main process validates the title.
4. The note path is resolved inside the notes directory.
5. Markdown content is returned to the renderer.

### Searching Notes

1. The renderer debounces the search query.
2. `useNotesList` calls `window.context.searchNotes(query)`.
3. The preload invokes the `searchNotes` IPC handler.
4. The main process validates the query.
5. The main process reads only safe Markdown files inside the notes directory.
6. Matching notes are returned as metadata and optional excerpts.

Search is local and has no persistent index. Internal filesystem paths are not returned to the renderer.

### Tagging Notes

Tags are persisted as frontmatter metadata inside the note Markdown file:

```markdown
---
tags: [work, study]
---
```

The main process owns parsing, validation, normalization, and serialization of tags. The renderer can request tag updates through `window.context.writeNoteTags(title, tags)`, but it does not receive file paths or access the filesystem.

When reading note content for the editor, the main process strips frontmatter so the editor shows only the note body. When saving note content, existing tags are preserved.

Tag filtering is a renderer concern. It filters the note metadata already returned by `getNotes` or `searchNotes`, so text search and tag filtering can be combined without adding a new filesystem query path.

### Saving A Note

1. The editor emits Markdown content changes.
2. The auto-save hook captures the current note title.
3. A throttled save writes `{ title, content }`.
4. The store saves by explicit title, not by the note selected at execution time.
5. The main process validates title and content before writing.

This avoids a race where content from a previous note could be saved into a newly selected note.

### Creating And Deleting Notes

Creation and deletion are initiated in the renderer but confirmed in the main process through native Electron dialogs.

Creation:

- opens a native save dialog
- validates that the selected path is inside the notes directory
- creates an empty Markdown file

Deletion:

- opens a native confirmation dialog
- validates the note title
- removes the corresponding Markdown file

## Filesystem Safety

Filesystem access is hardened in `src/main/lib/index.ts`.

Current protections:

- note title must be a string
- title cannot be empty
- title cannot be `.` or `..`
- title cannot contain `/` or `\`
- title cannot be an absolute path
- content passed to `writeNote` must be a string
- paths are built with `path.join` and `path.resolve`
- resolved note paths must remain inside the notes directory
- unsafe `.md` filenames are ignored when listing notes

The app normally stores notes under:

```text
~/NoteMark
```

Tests can override this with:

```text
NOTEMARK_HOME=/path/to/test/notes
```

This is used by Playwright smoke tests to avoid touching the real user notes directory.

## Auto-save

Auto-save lives in `src/renderer/src/hooks/useMarkdownEditor.tsx`.

Current behavior:

- saves are throttled
- pending throttled saves are cancelled on cleanup
- blur triggers an explicit save
- saves are executed with explicit `{ title, content }`
- breadcrumbs are recorded for auto-save scheduling, blur save, and auto-save errors

The current implementation does not yet show visible save status in the UI. That is planned for a future iteration.

## Markdown Preview

Markdown preview is a renderer-only concern. It uses the selected note content already loaded through the preload API and does not add new filesystem access to the renderer.

The preview uses `react-markdown` with GFM support. Raw HTML rendering is not enabled, and preview links are constrained to safe URL protocols before being rendered.

## Testing Strategy

The current E2E coverage is intentionally a smoke test, not full coverage.

Location:

```text
tests/e2e/notemark.smoke.spec.ts
```

The smoke test:

- builds the app
- launches the built Electron entrypoint
- uses a temporary notes directory through `NOTEMARK_HOME`
- prepares a Markdown note directly on disk
- selects and edits it through the UI
- waits for auto-save
- reloads the app
- verifies persistence
- searches notes by title and content
- selects a search result and verifies the matching editor content
- toggles between edit and preview mode
- verifies preview rendering for a heading, bold text, and a list item
- adds and removes a tag
- filters notes by tag
- combines text search with an active tag filter

Native create/delete dialogs are not covered yet because OS dialogs are less reliable to automate through Playwright.

## Observability Strategy

Sentry integration is split by process.

Main process:

- `src/main/observability/sentry.ts`
- uses `@sentry/electron/main`
- enabled only when `SENTRY_DSN` exists and the app is not in dev mode

Renderer process:

- `src/renderer/src/observability/sentry.ts`
- uses `@sentry/electron/renderer`
- enabled only when `VITE_SENTRY_DSN` exists and the app is not in dev mode

Privacy defaults:

- no note content is sent
- no path values are sent intentionally
- `beforeSend` removes sensitive fields
- user data is removed
- development mode is disabled by default

Current breadcrumbs are limited to auto-save events to keep noise low.

## Known Tradeoffs

- The renderer bundle grows when Sentry is included.
- Native dialogs are not covered by the current smoke test.
- Error UI is intentionally minimal.
- Save status is not visible yet.
- Note titles are included in Sentry breadcrumbs; future work may replace them with hashes or truncated values.

## Future Improvements

- Add visible save status.
- Add unit tests for filesystem validation.
- Add E2E coverage for create/delete flows.
- Add CI for typecheck, lint, format, build, and smoke tests.
- Improve renderer accessibility selectors for testing.
- Introduce a small Design System.
- Add AI-assisted note workflows once the core app is stable.
