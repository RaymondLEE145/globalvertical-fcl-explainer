# GlobalVertical — FCL Shipping Explained

A full-screen, interactive FCL responsibility experience for overseas customers of GlobalVertical. A customer chooses a trade term (**EXW, FOB, CIF**), destination (**Canada, United States, Australia**), service scope (**DAP or DDP**) and loading mode (**Consolidation at GlobalVertical China Warehouse or Factory Loading**). The page then animates the full journey from China to the delivery door, narrates each handoff in plain English and keeps every selector, timeline step, scene, document and URL in sync.

The design intentionally keeps the main screen minimal: the animation, four selectors, responsibility rail, transport controls and step timeline fill the first viewport. Long-form detail, the complete step breakdown, document checklist and DAP/DDP comparison live in on-demand drawers so the customer can watch first and read only when they want to.

**Live site:** <https://raymondlee145.github.io/globalvertical-fcl-explainer/>  
**Source repository:** <https://github.com/RaymondLEE145/globalvertical-fcl-explainer>

## What is in this build

- **Immersive flow experience** — a full-viewport animated logistics journey with China factory, GlobalVertical warehouse, container loading, seal lock, port crane, vessel, customs gate and destination map.
- **Authentic company logo** — the supplied company logo file is used unchanged (no redraw). The official GlobalVertical site lockup and official site mark are used for compact and icon slots. See [Logo and brand assets](#logo-and-brand-assets).
- **Four selectors** — compact, touch-friendly field chips with large bottom-sheet pickers and full keyboard support.
- **Responsibility rail** — Seller / GlobalVertical / Buyer segments that resize for EXW, FOB, CIF and DAP/DDP. Dragging or using the arrow keys reveals plain-English handoff callouts, including the FOB on-board risk shift, EXW factory-door boundary, CIF limits and DAP/DDP import differences.
- **Step timeline** — horizontal scrolling nodes with scroll-snap on touch, drag and wheel scrolling on desktop, animated current step, progress rail, pointer and keyboard navigation, the "Show only country-specific steps" filter and auto-centering of the active node.
- **Voiceover with audio-visual sync** — pressing Play starts an English narration for the current step. The same script is shown as captions. The scene and progress bar use the narration's estimated duration; Play/Pause/Resume keeps the speech and animation in step, and the next step begins when the current scene ends. The voiceover uses the browser's built-in Speech Synthesis API with natural English voice preferences. If the browser has no speech support, the visual experience and captions still run; there is no broken audio control.
- **Step breakdown on demand** — the Details button opens a complete step card with plain-English explanation, why it matters, who acts, GlobalVertical action, customer action, documents, what goes wrong if missed, the country-specific note and role handoff.
- **DAP vs DDP comparison drawer**, **dynamic document checklist** (filtered automatically by country, trade term, scope and loading mode, with local progress persistence, download and print), **share dialog** with a live state URL, and **error/loading/404 states**.
- **36 fully generated lanes** — 3 countries × 3 trade terms × 2 service scopes × 2 loading modes, 12 steps per lane, all centrally defined and validated in `lib/scenarios.ts`.
- **Country-specific truth** — Canada CARM authorization sits immediately before import clearance; U.S. ISF 10+2 sits immediately before vessel loading; Australia DAFF biosecurity clearance sits immediately after customs release and before final delivery.
- **Accessible, responsive engineering** — mobile-first CSS Grid/Flexbox, CSS variables, clamp typography, container queries, breakpoints at 360/390/768/1024/1440px, 100svh/100dvh usage, safe-area insets, WCAG AA colour contrast, visible focus states, 44px touch targets, keyboard-operable controls and Escape-closable native dialogs.
- **Performance** — the Three.js scene is code-split and loaded only inside `WebGLGate` after WebGL capability checks and visibility detection. Rendering pauses offscreen and when the page is hidden. DPR is capped, geometry and materials are shared inside the scene, and shadows are high-tier only.
- **Automatic lite fallback** — WebGL unavailable, low-end Android, data-saver/slow network or `prefers-reduced-motion` switches to `ThreeFallback`: a high-fidelity isometric SVG scene with CSS 3D depth and Framer Motion animation. No blank scene and no missing-video problem.
- **English-only visible UI** — every visible label, message, caption, SEO string and downloadable checklist is English. No Chinese text appears on the page.

## Tech stack

- Next.js 14.2 (App Router) + React 18 + TypeScript strict mode
- Tailwind CSS 3.4 with custom design tokens and component-layer CSS
- Framer Motion 11 for scene/rail/callout/page state animation
- Zustand 4 for scenario, playback, checklist and voiceover preferences
- React Three Fiber 8 + `@react-three/drei` 9 + Three.js 0.170 for the optional enhanced 3D scene
- Browser Speech Synthesis API for natural English narration
- `next/font/local` with locally hosted Manrope variable font

## Quick start

Requirements: Node.js 18.17 or newer, npm.

```bash
npm install
cp .env.example .env.local    # optional for local development
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production build and local production preview:

```bash
npm run build
npm run start
```

Useful checks:

```bash
npm run typecheck     # strict TypeScript, no emit
npm run verify        # typecheck + production build
npm run smoke         # browser verification suite against a running server
npm run assets        # regenerate icons, favicon, manifest and OG image
npm run build:pages   # static export to out/ for GitHub Pages
npm run publish:github # upload source to main and out/ to gh-pages via GitHub API
```

The smoke suite uses the installed Edge/Chrome through `playwright-core` and accepts `PREVIEW_URL` for a different base URL. Start the production server first (default expected URL is `http://127.0.0.1:3417/`), or test the deployed site:

```bash
PREVIEW_URL=http://127.0.0.1:3417/ npm run smoke
PREVIEW_URL=https://raymondlee145.github.io/globalvertical-fcl-explainer/ npm run smoke
```

To preview the static GitHub Pages export locally after `npm run build:pages`:

```bash
node tests/pages-preview-server.mjs
# http://127.0.0.1:4180/globalvertical-fcl-explainer/
```

## Environment variables

| Variable | Purpose | Default / build script value |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Origin used for canonical, Open Graph, structured data and the footer domain | `https://www.global-vertical.com`; GitHub Pages script uses `https://raymondlee145.github.io` |
| `NEXT_PUBLIC_CANONICAL_PATH` | Canonical path of this page on the production domain | `/fcl-shipping-explained`; GitHub Pages script uses `/globalvertical-fcl-explainer` |
| `NEXT_PUBLIC_BASE_PATH` | Sub-path for static export (set automatically by `npm run build:pages`) | empty for Vercel/local; `/globalvertical-fcl-explainer` on GitHub Pages |
| `GITHUB_PAGES` | Enables `output: 'export'`, `trailingSlash`, unoptimized images and the base path in `next.config.mjs` | set to `true` by `npm run build:pages` |

For Vercel or another host with a root deployment, set `NEXT_PUBLIC_SITE_URL` to the deployed origin and set `NEXT_PUBLIC_CANONICAL_PATH=/`. For GitHub Pages, `npm run build:pages` supplies the correct origin, canonical path and base path automatically. The share dialog always uses the live browser origin, so shared URLs work on local previews and on any deployment.

## How the experience works

### State and shareable URL

The selected lane and current step are encoded in the query string:

```text
/?country=CA&term=FOB&service=DAP&loading=consolidation&step=supplier-cargo-arrives
```

- `country`: `CA`, `US`, `AU`
- `term`: `EXW`, `FOB`, `CIF`
- `service`: `DAP`, `DDP`
- `loading`: `consolidation`, `factory`
- `step`: the current step id

Any selection change uses `history.replaceState` to update the URL without adding a history entry. On load, the URL wins over locally stored progress; when no lane is in the URL, saved progress restores the last lane and step. Checklist ticks, lite-mode preference and voice preference are stored under `localStorage` key `gv-fcl-progress-v1`.

### Voiceover and caption sync

`lib/narration.ts` builds a concise spoken script for each step:

1. Country-twist steps (CARM, ISF, DAFF) have hand-written voice lines that preserve the required compliance facts.
2. Other steps use the first sentences of the step's plain-English explanation, capped for a tight watch experience.
3. The estimated duration drives both the scene progress and auto-advance timer (`words / 2.45 + 0.8s`, clamped 6–30s).
4. Pressing Play/Pause controls both the animation and the utterance. Replay cancels and restarts the utterance from the beginning of the step. Moving to another step cancels the old utterance and starts the new one.
5. Preferred voices are selected from English voices, favouring Natural/Neural and Google voices when available.

Because browsers block unprompted speech, narration starts on the customer's first Play action. If Speech Synthesis is unsupported, the voice button is omitted and the animation falls back to the visual timer while captions remain available. Captions can be toggled with the CC button.

### Step data and documents

Each scenario object contains `id`, `country`, `tradeTerm`, `serviceScope`, `loadingMode`, `title`, `subtitle`, `heroSummary`, `steps` and `countryNotes`. Every step contains the full set of required fields (`title`, `plainEnglish`, `whyItMatters`, `whoActs`, `gvAction`, `customerAction`, `documents`, `riskIfMissed`, `countrySpecific`, `countryTag`, `animationKey`, `threeSceneKey`, `durationSec`, `roleHandoff`, `milestone`, optional `videoSrc`) plus `phase` and optional `voiceLine`.

`lib/scenarios.ts` builds all 36 scenarios and validates them at module load (12 steps, unique ids, required export titles, scoped import title, exact country-twist placement, required documents and notes). The document checklist in the Documents drawer is derived from each scenario's step documents, so changing the destination, trade term, DAP/DDP scope or loading mode changes the visible list automatically.

To add a lane or step:

1. Edit the typed builders and step drafts in `lib/scenarios.ts`.
2. Keep required document ids in `lib/types.ts` and metadata/guidance in `lib/copy.ts`.
3. Add a matching case to the scene config if you introduce a new `threeSceneKey` or `animationKey` (`lib/threeConfig.ts`, `components/ThreeScene.tsx`, `components/ThreeFallback.tsx`).
4. Run `npm run verify`, start the production preview, then run `npm run smoke`.

### Video slots

Every step exposes a future `videoSrc` following this path pattern:

```text
/public/videos/{country}/{term}/{service}/{mode}/{stepId}.mp4
```

Example: `/videos/ca/FOB/DAP/consolidation/supplier-cargo-arrives.mp4`.

The current experience intentionally uses the high-fidelity programmatic SVG/Canvas/Framer Motion scene plus optional WebGL 3D and voiceover, so there are no missing-media errors or blank placeholders. The path is reserved so recorded MP4 walkthroughs can be added later without changing the data shape.

## 3D and fallback strategy

`components/WebGLGate.tsx` checks device capability before loading anything 3D:

- WebGL support test (`webgl2` / `webgl` / `experimental-webgl`)
- `prefers-reduced-motion: reduce`
- `navigator.connection.saveData`, slow effective connection or low downlink
- low-end Android (low core count / low device memory)
- `prefers-reduced-data`

When 3D is allowed, the Three.js scene is dynamically imported only after the stage is in view and near the viewport. It renders only while the stage is intersecting and the document is visible; otherwise the render loop pauses. DPR is capped at 2, with mobile capped lower. Geometry and materials are shared through a resource context, and shadows are only enabled on high-tier devices.

When 3D is unavailable or disabled, `ThreeFallback` renders a hand-built isometric SVG diorama with the same story beats: factory, warehouse, racks, container truck, port crane, ship, customs gate, destination map tile and delivery van, with moving route, vessel, crane hook, van and an active-zone beacon. The result is deterministic, crisp and free of missing assets.

A user on a capable device can still choose **Lite** in the player controls; the preference is remembered. The voice button, captions, timeline and everything else remain available in both modes.

## Logo and brand assets

No company logo was redrawn as a replacement. The brand files are the actual supplied and official assets:

- `public/brand/globalvertical-logo.png` — supplied company logo, copied unchanged (199×73). Used for the standalone full lockup.
- `public/brand/globalvertical-site-logo.png` — the official GlobalVertical site lockup (180×51). Used for the compact header lockup.
- `public/brand/globalvertical-mark.png` and `public/brand/site-favicon.ico` — the official GlobalVertical site mark / favicon assets. Used for the icon variant, favicon and derived app icons.
- `public/og-image.png` — rendered from `scripts/og-template.html`, using the real supplied logo image.
- `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/apple-touch-icon.png` — generated on a white background from the official mark.
- `public/manifest.webmanifest` — PWA manifest with English name, description and icons.

`components/ResponsiveLogo.tsx` renders these real image assets through a variant map (`full`, `compact`, `icon`); it does not create or recolour a logo. To refresh derived assets, run `npm run assets` (requires Edge/Chrome for the Open Graph screenshot; a sharp/SVG fallback is included).

## Project structure (key files)

```text
app/
  layout.tsx, page.tsx, globals.css
  loading.tsx, error.tsx, not-found.tsx
  robots.ts, sitemap.ts
  fonts/Manrope-Variable.woff2
components/
  HomeExperience.tsx         immersive page shell and drawers
  SiteHeader.tsx, Footer.tsx, ResponsiveLogo.tsx, Sheet.tsx
  ScenarioSelector.tsx       4 field chips + bottom-sheet pickers
  ResponsibilitySlider.tsx   anchored handoff rail and callouts
  Timeline.tsx, ProgressRail.tsx
  ScenePlayer.tsx            animated stage, HUD, voiceover, captions, controls
  WebGLGate.tsx, ThreeScene.tsx, ThreeFallback.tsx
  StepCard.tsx, RiskCallout.tsx, RoleHandoff.tsx, CountryTwistBadge.tsx
  DesktopStepPanel.tsx, MobileStepDrawer.tsx
  ComparisonDrawer.tsx, DocumentChecklist.tsx, ShareDialog.tsx
  CountryFlag.tsx, Icons.tsx
lib/
  scenarios.ts               all 36 lanes + validation
  countries.ts, terms.ts, copy.ts, types.ts
  narration.ts, device.ts, threeConfig.ts
  store.ts, useScenarioView.ts, urlState.ts
public/
  brand/, icons/, favicon.ico, apple-touch-icon.png, og-image.png, manifest.webmanifest
scripts/
  generate-assets.mjs, og-template.html
  build-pages.mjs, publish-github.mjs
tests/
  smoke.mjs, pages-preview-server.mjs
docs/
  preview-desktop.png, preview-mobile.png
```

## Verification performed

On the delivered build (Windows, Node 24.22, npm 11.19, Edge headless through Playwright Core):

- `npm run typecheck` — **passed** (strict TypeScript, 0 errors)
- `npm run verify` — **passed** (normal production build and static route generation)
- `npm run build:pages` — **passed** (static export with base-path-aware metadata and assets)
- `npm run smoke` against the live GitHub Pages URL — **23/23 checks passed**, covering:
  - authentic logo load and English H1/meta
  - full interface fitting the 1440×900 and 390×844 first viewports
  - no horizontal overflow at 360, 390, 768, 1024 and 1440px
  - 44px minimum touch targets for visible controls
  - all 36 lanes: 12 steps, required export titles, scoped import titles, exact CARM/ISF/DAFF placement, rail percentages, URL restoration
  - Canada CARM, U.S. ISF and Australia DAFF boundary copy and required compliance phrases
  - DAP→DDP import-step retitling and step remapping
  - responsibility rail widths and all five required handoff callouts
  - timeline filter switch, keyboard arrow navigation and stage Space play/pause
  - step details, document checklist persistence, comparison and share drawers with Escape close
  - voiceover start, caption/text match, pause, resume and automatic step advance using a deterministic speech-synthesis stub (so headless tests do not need audio hardware)
  - `prefers-reduced-motion` automatic vector fallback
  - English-only visible page text and 404 page
- Manual browser screenshots at 1440×900 and 390×844 are in `docs/preview-desktop.png` and `docs/preview-mobile.png`.

The WebGL 3D scene was also exercised in headless Edge with SwiftShader; it is dynamically loaded only when device checks pass and gracefully falls back otherwise. Browser-specific audio voices vary by OS and installed voices; the UI and timing use the same script and timing model in every case.

## Deployment

### Live GitHub Pages deployment

The site is deployed from the existing GitHub account **RaymondLEE145** (the account already used by the other projects in this workspace):

- **Live URL:** <https://raymondlee145.github.io/globalvertical-fcl-explainer/>
- **Repository:** <https://github.com/RaymondLEE145/globalvertical-fcl-explainer>
- **Source branch:** `main`
- **Published site branch:** `gh-pages` (contents of `out/` plus `.nojekyll`)
- **Pages settings:** Deploy from a branch → `gh-pages` → `/ (root)`

The static export uses the project-page base path `/globalvertical-fcl-explainer`. All scripts, styles, logos, icons, manifest and metadata are generated with that path. `next.config.mjs` switches to static export mode only when `GITHUB_PAGES=true`; normal `npm run build` remains a regular Next.js build for Vercel or a Node host.

To rebuild and republish after a change (requires git and a logged-in `gh` CLI, or `GITHUB_TOKEN` with repo access):

```bash
npm run build:pages
npm run smoke                  # use PREVIEW_URL=... for a non-default target
npm run publish:github         # uploads main + gh-pages and verifies Pages status
```

`npm run publish:github` uses the GitHub REST API, so it also works where direct `git push` to github.com is blocked. It reads the token from `GITHUB_TOKEN` or `gh auth token`. Set `GITHUB_OWNER` / `GITHUB_REPO` to target another repository, or pass `--pages-only` / `--source-only`.

The GitHub Pages static site was verified against the live URL with the same 23-check browser suite as the local build: all 36 lanes, selector and rail interactions, CARM/ISF/DAFF placement, language/meta checks, mobile and desktop layouts, voice controls, drawers, keyboard controls and fallback modes pass.

### Vercel / Netlify alternative

This folder is also Vercel-ready (Next.js framework detection, `vercel.json`, env example, production start script). One-command deployment with a Vercel account/token:

```bash
VERCEL_TOKEN=<your-token> npx vercel@latest deploy --prod --yes
```

or, after `npx vercel@latest login`:

```bash
npm run deploy
```

When deploying to Vercel, set `NEXT_PUBLIC_SITE_URL` to the assigned production origin and, if serving from the root, `NEXT_PUBLIC_CANONICAL_PATH=/`. Netlify alternative: connect the repository to Netlify with build command `npm run build` and rely on its Next.js runtime, or use `npx netlify-cli deploy --build --prod` after `npx netlify-cli login`.

## Notes and boundaries

- This is an educational walkthrough, not legal, customs or tax advice. The page tells customers to rely on their contract, carrier terms and current border requirements; those requirements and local practice can change.
- The narration voice is generated by the customer's browser Speech Synthesis voices. It is intentionally not a downloaded audio file so the guide stays fast, offline-capable and maintainable across 36 lanes. Captions mirror the spoken script exactly.
- The "Lite" player control is shown only when the device qualifies for 3D; all other devices stay in the automatic lite path.
- Incoterms® is a trademark of the International Chamber of Commerce.
