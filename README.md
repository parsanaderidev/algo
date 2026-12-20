<div align="center">
  <img src="app/icon.svg" alt="Algo logo" width="56" height="56" />
  <h1>Algo</h1>
  <p>A minimal, client-side algorithm and flowchart builder for writing structured pseudocode and visualizing standard flowcharts.</p>
  <p>
    <a href="https://algoorithm.vercel.app">Live Application</a>
    &middot;
    <a href="#features">Features</a>
    &middot;
    <a href="#architecture">Architecture</a>
    &middot;
    <a href="#getting-started">Getting Started</a>
  </p>
</div>

<p align="center">
  <a href="https://algoorithm.vercel.app">
    <img src="public/og.png" alt="Algo — Algorithm & Flowchart Builder" width="100%" />
  </a>
</p>

## Overview

Algo is a lightweight, zero-backend web application for authoring step-by-step algorithms and translating them into standard flowcharts directly in the browser. All documents, edits, and preferences are persisted locally in `localStorage`.

Designed as a sibling to [Radix](https://github.com/parsanaderidev/radix), Algo shares the same neutral-first visual system, hairline borders, crisp typography, and system-aware light and dark themes. It supports both English (LTR) and Persian (RTL) interfaces with reversible algorithm localization and script-aware vector/raster export.

## Features

### Algorithm Editor
- Build structured pseudocode sequences with seven standard step types: `Start`, `Input`, `Output`, `Process`, `Condition`, `Loop`, and `End`.
- Add, insert, edit, reorder, duplicate, and delete steps directly from the editor.
- Convert a written algorithm into a connected flowchart layout in one click.

### Flowchart Canvas
- Create, position, edit, connect, and delete standard flowchart symbols:
  - **Oval** — Start / End
  - **Parallelogram** — Input / Output
  - **Rectangle** — Process / Operation
  - **Diamond** — Condition / Decision
- Draw directional edges with magnetic port handle snapping, branch labels (`Yes` / `No`), and loop back-edges.
- Zoom, pan, fit to view, and inspect or edit selected nodes and edges via the dedicated inspector panel.

### Templates & Document Management
- Includes **32 built-in algorithm templates** across four categories:
  - **Basic** (7 templates)
  - **Conditions** (7 templates)
  - **Loops** (9 templates)
  - **Arrays & Classic** (9 templates)
- Create, switch between, rename, and delete multiple algorithm documents with automatic `localStorage` persistence.
- Deterministic initial document IDs ensure clean SSR output and mismatch-free React hydration.

### History & Keyboard Shortcuts
- Per-document undo/redo history stack.
- Global shortcuts (outside active text inputs):
  - `Ctrl+Z` / `Cmd+Z` — Undo
  - `Ctrl+Shift+Z` / `Cmd+Shift+Z` or `Ctrl+Y` / `Cmd+Y` — Redo

### Bilingual Support (English & Persian)
- Full LTR (English) and RTL (Persian) UI switching with persisted language preference.
- Reversible EN/FA localization for algorithm text, boundary labels, and flowchart edge labels.
- Script-aware typography pairing `Plus Jakarta Sans` and `JetBrains Mono` for Latin/code with `Peyda` and `Vazirmatn` for Persian.

### Export
- Export flowcharts as styled **SVG** or **PNG** directly from the client.
- Mixed-script text splitting renders Persian and Latin runs with their respective font families and directionality inside exported graphics.
- Adapts exported header, footer, and alignment automatically for RTL and light/dark themes.

### Accessibility & Theming
- System-aware light and dark color schemes with a manual toggle in the header.
- Semantic HTML, visible focus indicators, and responsive layouts across desktop and mobile viewports.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI & Styling | React 19, Tailwind CSS 4, Lucide React |
| Language | TypeScript (strict mode) |
| Runtime & Package Manager | Bun |
| Testing | Vitest |
| Linting | ESLint |
| Deployment | Vercel |

## Architecture

```text
app/
  globals.css                Design tokens, theme variables, and typography
  icon.svg                   Adaptive light/dark geometric brand mark
  layout.tsx                 Root layout, font loading, OG/Twitter/canonical metadata
  page.tsx                   Main workspace entry page
components/
  algo/
    AlgorithmEditor.tsx      Structured step-by-step pseudocode editor
    AlgoWorkspace.tsx        Document state, history stack, keyboard shortcuts, mode switch
    DocumentBar.tsx          Multi-document selector, creation, rename, and deletion
    FlowchartCanvas.tsx      Interactive SVG canvas, pan/zoom, magnetic connectors
    FlowchartInspector.tsx   Contextual inspector for selected nodes and edges
    FlowchartNode.tsx        Standard flowchart shape renderer
    TemplatePicker.tsx       Categorized browser for the 32 built-in templates
  ui/
    CustomSelect.tsx         Accessible portal-backed select control
  AlgoLogo.tsx               Inline geometric A brand mark
  Footer.tsx                 Minimal footer attribution
  Header.tsx                 Header with branding, language/theme toggles, and GitHub link
  LanguageProvider.tsx       React context for EN/FA locale and document direction
  LanguageToggle.tsx         English / Persian language switcher
  ThemeToggle.tsx            System-aware light / dark theme switcher
lib/
  config.ts                  Site metadata, URLs, and author configuration
  examples.ts                ID generator and starter document constructors
  flowchart-export.ts        Mixed-script SVG/PNG renderer and download utilities
  flowchart-layout.ts        Shape dimensions, port anchors, edge routing, and snapping
  history.ts                 Undo/redo stack helpers
  i18n.ts                    EN/FA dictionaries and reversible algorithm localization
  storage.ts                 localStorage persistence and deterministic initial state
  sync.ts                    Algorithm-step to flowchart-layout converter
  templates.ts               32 categorized bilingual algorithm templates
public/
  images/                    Static profile imagery
  og.png                     Static 1200x630 Open Graph preview image
tests/
  flowchart-layout.test.ts   Geometry, routing, snapping, and bounds tests
  history.test.ts            Undo/redo stack behavior tests
  i18n.test.ts               Localization and RTL helper tests
  sync.test.ts               Text-to-flowchart conversion tests
  templates.test.ts          Template integrity and structure tests
types/
  algo.ts                    Core TypeScript interfaces and shape/step metadata
```

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) `>= 1.0` (or Node.js with npm)

### Installation

```bash
git clone https://github.com/parsanaderidev/algo.git
cd algo
bun install
```

### Development

```bash
bun run dev
```

Open `http://localhost:3000` in your browser.

### Quality Checks & Build

```bash
bun run typecheck   # TypeScript type verification (tsc --noEmit)
bun run lint        # ESLint static analysis
bun run test        # Vitest unit test suite (21 tests)
bun run build       # Production Next.js build
```

## Metadata & Deployment

Algo is a static-friendly Next.js application deployed on [Vercel](https://vercel.com/) at [algoorithm.vercel.app](https://algoorithm.vercel.app).

- Open Graph and Twitter card metadata are configured in `app/layout.tsx` and prerendered into the initial HTML response.
- The canonical site URL defaults to `https://algoorithm.vercel.app` and can be overridden with the `NEXT_PUBLIC_SITE_URL` environment variable.
- The repository link can be overridden with `NEXT_PUBLIC_GITHUB_URL`.
- Social link previews are served from the static `1200x630` asset at `public/og.png` (`/og.png`).

## Related Projects

- [Radix](https://github.com/parsanaderidev/radix) — Sibling project sharing Algo's neutral-first design language and minimal interface philosophy.

## License

Released under the [MIT License](./LICENSE). Copyright (c) 2026 Parsa Naderi.
