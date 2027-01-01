# Summary

A 100% client-side copywriting and tone diagnostics web application supporting **English (`en`)** and **Turkish (`tr`)** copy inputs alongside a bilingual **EN / TR** interface. Deterministic linguistic heuristics run synchronously in pure TypeScript while semantic zero-shot classification runs off the main thread in a WebAssembly Web Worker—so user copy never leaves the browser.

**Live App:** [https://mukumbasar.github.io/cintexx/](https://mukumbasar.github.io/cintexx/)

# How It Works

- **Copy Editor & Local Persistence:** Built on TipTap + Zustand with drag-and-drop plain-text import (`.txt` / `.md` up to 500 KB), bounded 3-step Undo (including cleared or sample-replaced drafts), reading time estimation, automatic `en`/`tr` language detection, and `localStorage` draft persistence (ProseMirror JSON + plain text only).
- **Deterministic Diagnostics (`src/engine/`):** Computes **Ego Ratio**, **Authority**, **Passive Voice**, **Sensory & Concrete**, and **Readability** synchronously with Unicode-aware word boundaries (`\p{L}` / `\p{N}` with `/u`) for accurate Turkish agglutination and `İ/i` casing, returning exact character offsets for inline highlights.
- **Client-Side ML Pipeline (`src/workers/`):** Runs a single shared quantized multilingual NLI model (`onnx-community/multilingual-MiniLMv2-L6-mnli-xnli-ONNX`, `device: 'wasm'`, `dtype: 'q8'`) inside a dedicated Web Worker with monotonic `requestId` cancellation and bounded 300-entry LRU caches to evaluate **Spam**, **Benefit vs. Spec**, **Opening Hook**, and **Tone Voice**.
- **Tone Alignment Synthesis:** Blends calibrated ML voice predictions with profile-specific weightings across all **8 Copy Metrics** against the selected **Target Tone Profile** (`Casual`, `Corporate`, `Sales`, `Technical`). Switching profiles recomputes alignment instantaneously without re-running the worker.
- **Interactive UI:** Built with React and Tailwind CSS, featuring Light/Dark soft-tactile themes, on-demand card-driven inline highlights with localized floating tooltips, `!` metric info popups, Target Tone-matched **Sample / Örnek** drafts, a one-click **Copy Report / Raporu Kopyala** exporter, and a `#terms`-synced **Terms of Use & Disclaimer** modal.

## Disclaimer & Attribution

> **Disclaimer:** This project is a portfolio tool provided "as is" for informational and editing assistance only. Scores and classifications are automated heuristic and AI estimates—not guarantees of deliverability, conversions, or outcomes. You are solely responsible for any copy you publish or send. Client-side NLI inference is powered by [`@huggingface/transformers`](https://github.com/huggingface/transformers.js) running [`onnx-community/multilingual-MiniLMv2-L6-mnli-xnli-ONNX`](https://huggingface.co/onnx-community/multilingual-MiniLMv2-L6-mnli-xnli-ONNX).

# Tech Stack

- **Frontend & UI:** React 19, TypeScript (strict mode), Tailwind CSS v4, Vite
- **Editor & State:** TipTap (ProseMirror), Zustand
- **Client-Side ML:** `@huggingface/transformers` (WebAssembly / ONNX Runtime Web)
- **Testing & Tooling:** Vitest, React Testing Library (`jsdom`), Biome

# Application Preview

### Main Workspace:

![Main Workspace](images/main-v2.png)

### Inline Highlights:

![Inline Highlights](images/highlights-v2.png)

### Metrics and Tone Alignment:

![Metrics and Tone Alignment](images/metrics-and-tone-v2.png)

# Prerequisites

- Git
- Node.js 20+ (22 LTS recommended)
- npm

# Installation & Setup

1. **Clone the repository:**

   ```bash
   git clone https://github.com/mukumbasar/cintexx.git
   cd cintexx
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

# Running Locally

Start the local development server:

```bash
npm run dev
```

Build and preview the production bundle locally:

```bash
npm run build
npm run preview
```

# Running Tests & Checks

Run TypeScript strict type checking:

```bash
npm run typecheck
```

Run the full Vitest suite (engine, worker protocol, services, and jsdom UI tests):

```bash
npx vitest run
```

Run a single test file:

```bash
npx vitest run src/engine/toneAlignment.test.ts
```

Run Biome formatting and lint checks:

```bash
npm run check
```

# Frequently Asked Questions (FAQ)

- ### Why run ML 100% client-side in WebAssembly?
Running inference directly in a browser Web Worker eliminates backend hosting costs, removes API keys/rate limits, and guarantees that user drafts never leave their device. After the first download, the quantized model weights are cached locally by the browser.

**Alternatives considered:** Server-hosted inference APIs, third-party LLM API calls.

- ### Why `multilingual-MiniLMv2-L6-mnli-xnli-ONNX` (`q8`)?
A single quantized multilingual XNLI model handles both English and Turkish zero-shot classification (Spam, Benefit vs. Spec, Opening Hook, and Tone Voice) at a compact download footprint, and fuses cleanly with deterministic bilingual rules for fast, calibrated feedback.

- ### Does my copy ever leave my browser?
No. All deterministic heuristics and WASM inference execute locally on your machine. The only network requests are fetching the static app assets, the `Inter` Google Font stylesheet, and the remote ONNX model weights on first load.
