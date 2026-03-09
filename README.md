# GitHub Workflows Visualizer

A 100% client-side tool to visualize GitHub Actions workflow files as interactive execution graphs. No server, no upload — everything runs in your browser.

**[Live Demo](https://vasco-fund.github.io/github-workflows-visualizer/)**

## Features

- **Directory picker** — select your `.github/workflows` directory directly from the browser
- **Execution graph** — jobs are laid out automatically based on their `needs` dependencies
- **Steps inline** — every step is visible directly on the graph nodes (action, script, conditional)
- **Detail panel** — click any job or step to inspect:
  - Conditions (`if`), runner, environment, matrix strategy
  - Action (`uses`) with all inputs (`with`)
  - Shell scripts (`run`) with shell type
  - Environment variables, permissions, outputs, concurrency
  - Container, services, secrets, timeout
- **Multi-workflow tabs** — switch between all workflow files in the directory
- **Dark theme** — GitHub-inspired dark UI

## Usage

### Online

Visit the [live demo](https://vasco-fund.github.io/github-workflows-visualizer/) and click **Open Workflow Directory** to select a local folder containing `.yml`/`.yaml` workflow files.

> Requires a Chromium-based browser (Chrome, Edge, Brave, Arc) for the File System Access API.

### Local

```bash
git clone https://github.com/vasco-fund/github-workflows-visualizer.git
cd github-workflows-visualizer
yarn install
yarn run dev
```

Then open `http://localhost:3333`.

## Build

```bash
yarn run build
```

Static output goes to `dist/`, ready to be deployed anywhere.

## Tech Stack

- [Vite](https://vite.dev/) — build tooling
- [TypeScript](https://www.typescriptlang.org/) — vanilla, no framework
- [js-yaml](https://github.com/nodeca/js-yaml) — YAML parsing
- [@dagrejs/dagre](https://github.com/dagrejs/dagre) — directed graph layout

## Browser Support

Requires the [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_Access_API) (`showDirectoryPicker`), available in Chromium-based browsers.

## License

[MIT](LICENSE)
