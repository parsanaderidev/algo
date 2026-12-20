# Algo

A minimal algorithm and flowchart builder.

---

## Overview

Algo is a clean, lightweight web application for writing algorithms in pseudocode and visualizing them as standard flowcharts. Everything runs locally in the browser with automatic persistence and zero backend dependencies.

Designed as a sibling of [Radix](https://github.com/parsanaderidev/radix), it follows the same neutral-first design system, hairline borders, and light/dark theme support.

## Features

- **Text-based algorithm editor**: Build structured sequences using `Start`, `Input`, `Output`, `Process`, `Condition`, `Loop`, and `End` steps. Add, insert, edit, reorder, copy, and delete steps directly.
- **Standard flowchart builder**: Create, move, edit, connect, and delete standard flowchart shapes:
  - **Oval**: Start / End
  - **Parallelogram**: Input / Output
  - **Rectangle**: Process / Operation
  - **Diamond**: Condition / Decision
  - **Directional arrows**: Connect steps, add `Yes` / `No` branch labels, and draw loop back-edges
- **One-click flowchart generation**: Convert a text-based algorithm into a connected flowchart layout.
- **Canvas controls**: Drag nodes with snap-to-grid, zoom, pan, fit to view, and export the flowchart as SVG.
- **Local persistence**: Algorithms are saved automatically in `localStorage`. Create, switch between, rename, and delete multiple algorithms, or start from built-in examples (`Even or Odd`, `Sum 1 to N`, `Max of Two`).
- **Light & dark themes**: System-aware color scheme with a manual toggle in the header.
- **Accessible & responsive**: Semantic HTML, keyboard-friendly controls, visible focus states, and usable layouts on desktop and mobile.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **UI**: React 19, Tailwind CSS 4, Lucide React
- **Language**: TypeScript (strict mode)
- **Runtime & Package Manager**: Bun
- **Testing**: Vitest
- **Linting**: ESLint

## Architecture

```text
app/                  Next.js App Router layout, global styles, favicon, and OG image
components/
  algo/               Workspace, algorithm editor, document bar, flowchart canvas, node, and inspector
  AlgoLogo.tsx        Minimal geometric A brand mark
  Header.tsx          Compact header with GitHub link and theme toggle
  Footer.tsx          Minimal footer attribution
  ThemeToggle.tsx     System-aware light/dark theme switcher
lib/
  config.ts           Site metadata and repository configuration
  examples.ts         Starter algorithms and document constructors
  flowchart-layout.ts Shape geometry, port anchors, edge routing, and bounds
  storage.ts          localStorage persistence and React external store
  sync.ts             Text-to-flowchart layout converter
types/                Shared TypeScript definitions
tests/                Vitest unit tests
```

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (`>= 1.0`)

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

### Verification

```bash
bun run typecheck
bun run lint
bun run test
bun run build
```

## Deployment

Algo is a static-friendly Next.js application and deploys directly to [Vercel](https://vercel.com/).

## License

MIT License. See [LICENSE](./LICENSE) for details.
