# WebMorph

**SNH-WD-02: Interfaces That Reconfigure Around User Intent**

WebMorph is a full-stack intent-driven adaptive UI platform that dynamically restructures its layout topology, visual hierarchy, information density, and action controls around the operator's real-time intent across **FinTech Ops** and **Healthcare / ICU Triage**.

## Architecture

- **`/client`** (`React 18` + `Vite` + `TypeScript` + `Tailwind CSS` + `Framer Motion` + `Lucide Icons`):
  - Structural layout morphing using shared `framer-motion` `LayoutGroup` & `layoutId` tokens across 4 distinct topologies.
  - Natural-language intent bar, `Cmd+K` / `Ctrl+K` command palette, Hands-Free Voice-to-Morph (`SpeechRecognition`), Active Role switcher, Urgency selector (`All` / `Elevated` / `Critical`), Focus / Accessibility Mode, Live `X-Ray Schema` layout compiler inspector, and a guided 60-Second Evaluator Demo Tour.
- **`/server`** (`Node.js` + `Express` + `TypeScript` + `@google/genai` + local JSON persistence):
  - `POST /api/intent/morph` — Classifies intent via Gemini (`gemini-2.5-flash` structured JSON output when `GEMINI_API_KEY` is configured) with an instant deterministic keyword/urgency fallback.
  - `GET /api/telemetry?domain=fintech|healthcare` — Serves live operational state for FinTech Ops and Healthcare / ICU Triage.
  - `POST /api/telemetry/simulate-incident` & `POST /api/telemetry/reset` — Triggers or resets live operational spikes.
  - `GET /api/preferences` & `POST /api/preferences` — Persists per-domain, per-mode `pinned` and `hidden` widget preferences in `server/data/preferences.json`.
  - `POST /api/actions/execute` & `POST /api/actions/rollback` — Executes contextual resolution actions and returns auditable receipts with one-click Rollback / Undo.

## Getting Started

1. **Install dependencies** across root, `/server`, and `/client`:
   ```bash
   npm run install:all
   ```
2. **Optional environment config**: Copy `.env.example` to `.env` (or `server/.env`) and set `GEMINI_API_KEY`. When omitted, WebMorph runs with its instant deterministic intent classifier.
3. **Start both frontend and backend concurrently**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend: `http://localhost:4000`
4. **Typecheck & production build**:
   ```bash
   npm run typecheck
   npm run build
   ```

## Adaptive Topologies

1. **Overview (`overview`)**: 3-column dark-mode bento telemetry grid (`#0B0F19` / `#111827` / `#1F2937` / `#A3E635`) with custom SVG sparklines, LED meters, persistent Pin/Hide controls, and 3-click implicit behavioral intent detection.
2. **Investigation (`investigation`)**: 4-stage sequential horizontal pipeline (`01 Scope Impact` -> `02 Root Cause Analysis` -> `03 Correlated Events` -> `04 Resolution Controls`) with stage navigation tabs, glowing indigo AI Explainability banner, and auditable post-action rollback receipts.
3. **Emergency (`emergency`)**: High-contrast single-column triage stack (`01 CRITICAL`, `02`, `03`) triggered by Critical urgency or crisis queries, featuring enlarged typography, immediate mitigation CTAs, and an expandable collapsed Secondary metrics bar.
4. **Executive (`executive`)**: Spacious 2-column leadership brief hiding low-level CPU/sensor logs and highlighting strategic KPIs alongside an auto-generated Executive Summary.
