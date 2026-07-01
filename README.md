# NoteMark

## Overview

NoteMark is a user-friendly note-taking application built with React and Electron. It provides an intuitive interface that allows users to create, read, update, and delete notes effortlessly.

## Features

- Create, read, update, and delete notes
- Intuitive user interface
- Built with React and Electron for cross-platform compatibility

## Installation

Follow these steps to install NoteMark:

1. Clone the repository:

```
git clone https://github.com/your-username/NoteMark.git
```

2. Navigate into the project directory:

`cd NoteMark`

3. Install the dependencies:

`npm install`

On Windows PowerShell, if running `npm` is blocked by the local execution policy, use:

`npm.cmd install`

### Usage

To start the application, run the following command in your terminal:

`npm run dev`

On Windows PowerShell, the equivalent command is:

`npm.cmd run dev`

### Scripts

- `npm run dev`: starts the Electron app in development mode.
- `npm run start`: previews the built app.
- `npm run typecheck`: checks TypeScript for the main, preload, and renderer code.
- `npm run lint`: checks code with ESLint.
- `npm run lint:fix`: fixes ESLint issues when possible.
- `npm run format:check`: checks formatting with Prettier.
- `npm run format:write`: formats files with Prettier.
- `npm run build`: runs typecheck and creates a production build.

### Project Structure

- src/: Contains the main source code.
- components/: Contains reusable React components.
- hooks/: Contains custom React hooks.
- store/: Contains Jotai state atoms and logic.
- utils/: Contains utility functions.
- main.tsx: The entry point for the Electron main process.
- preload.ts: Preload script for Electron API.
