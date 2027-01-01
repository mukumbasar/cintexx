# Project: cintexx

100% client-side copywriting and tone diagnostics app supporting **English (`en`)** and **Turkish (`tr`)** copy with a bilingual **EN / TR** UI (docs stay in English). Detailed feature and UI specs live in `docs/ROADMAP.md`; exact dependency versions live in `package.json`.

## Strict Boundaries

- **Git:** NEVER run `git commit`, `git push`, `git amend`, `git reset`, or stage files. Read-only git commands (`status`, `diff`, `log`) are allowed; the human handles all commits.
- **Dependencies:** NEVER install, update, or remove packages (`npm install`, `pnpm`, `yarn`, `brew`, etc.). Use only packages already in `package.json`; if another library is needed, propose it and wait for human installation.
- **No One-Shotting:** Execute only the specific roadmap step or ad-hoc task explicitly requested. Never combine unrequested steps or pre-build future features; stop after completing the requested task and wait.
- **Roadmap Checkboxes:** NEVER tick or modify completion checkboxes (`- [x]` / `- [ ]`) in `docs/ROADMAP.md`.
- **Minimal Scope:** Modify or create only files required for the requested task.

## Security & Privacy

- **100% Client-Side Privacy:** Never transmit user copy, metrics, or telemetry over the network (network requests are strictly limited to remote model/WASM weights and static Google Fonts `Inter` stylesheets). Wrap all `localStorage` reads/writes in `try/catch`; persist editor drafts strictly as ProseMirror JSON + plain text (never raw HTML).
- **No Raw HTML / XSS:** Never use `dangerouslySetInnerHTML`, `innerHTML`, or `eval`. Validate dropped files (`.txt`/`.md` only, ≤ 500 KB) and clipboard pastes (≤ 500 KB UTF-8 total), inserting imported text strictly as plain text. Render all UI, tooltip, and diagnostic text as plain React nodes.
- **Safe Text Engine (`src/engine/`):** Use `Set`/`Map` (never plain object indexing) for dictionaries to avoid prototype-key collisions, and write linear-time regexes without nested quantifiers to prevent ReDoS.

## Tech Stack & Allowed Packages

Exact versions live in `package.json`:

- **Runtime & UI:** `react`, `react-dom`, `typescript` (strict mode via `tsconfig.app.json`)
- **Rich Text Editor:** `@tiptap/core`, `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`
- **State Management:** `zustand`
- **Client-Side ML:** `@huggingface/transformers` (`onnx-community/multilingual-MiniLMv2-L6-mnli-xnli-ONNX`, `device: 'wasm'`, `dtype: 'q8'`)
- **Styling:** `tailwindcss`, `@tailwindcss/vite` (entry at `src/index.css`)
- **Build, Test & Lint:** `vite`, `@vitejs/plugin-react`, `vitest`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, `@biomejs/biome`

## Architecture & UI Rules

Enforce strict one-way dependencies (`features` -> `store` -> `services` -> `workers` -> `engine`):

- `src/engine/`: Pure TypeScript analysis logic only — **NO React, NO DOM (`window`/`document`), NO side effects**. Always use Unicode-aware boundaries (`\p{L}` / `\p{N}` with `/u`, never ASCII `\b`) for accurate Turkish (`ı, ğ, ü, ş, ö, ç`, `İ/i`) handling.
- `src/workers/`: Web Worker ML inference only — **NO React, NO DOM/`window` access**. Import pure logic only from `src/engine/`.
- `src/services/`: Pure TypeScript helpers (worker client, debounce, `i18n`, storage, file import, sample copy, report formatting) — **NO React/JSX**.
- `src/store/`: Zustand stores — **NO JSX/UI**. Target Tone changes must recompute alignment synchronously in `src/engine/` without re-running the worker.
- `src/features/` & `src/App.tsx`: Feature-scoped React UI following `docs/ROADMAP.md` (Step 1) and semantic theme tokens in `src/index.css` (Light/Dark soft-tactile `Inter` palette).
- **Styling & Accent Discipline:** Use Tailwind utilities directly (avoid custom CSS unless required). Reserve `#f26419` (`bg-accent` / `--palette-orange`) strictly for the brand `i` dot, Target-Tone-aware metric attention warnings / `Off-tone` alignment warning, and editor `friction` highlights.

## Coding, Testing & Exit Gate

- Define explicit TypeScript types/interfaces for all inputs and outputs; never use `any`.
- Write concise, high-signal co-located Vitest tests (`*.test.ts` / `*.test.tsx`) for every task:
  - `src/engine/*.test.ts`: EN/TR inputs (including Turkish diacritics & `İ/i` casing), match offsets, thresholds, and empty/edge cases.
  - `src/workers/*.test.ts`: `postMessage` contracts, init progress/error states, stale `requestId` cancellation, and heuristic + ML fusion.
  - `src/features/*.test.tsx` & `src/App.test.tsx`: Start line 1 with `// @vitest-environment jsdom`; test rendering, interactions, and wiring.
- **Exit Gate:** Run `npm run typecheck`, `npx vitest run`, `npm run check` (`biome check --write .`), and `npm run build`, confirm all four pass, summarize changes concisely, and wait for user approval.
