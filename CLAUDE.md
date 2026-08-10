# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Iniciativa 07 — Generador de Design Systems con IA (Baufest, Programa AI · DxD). A Next.js app that takes brand
inputs (colors, font, shape preset, or a free-text brand description) and generates a complete design system —
color roles, typography scale, and corner-radius tokens — enforcing WCAG AA contrast, exported as W3C DTCG JSON
tokens for import into Figma via the "Design Tokens Manager" plugin. See [README.md](README.md) for the product
pitch and [Bitacora_Implementacion_Figma_Template.md](Bitacora_Implementacion_Figma_Template.md) for the
Figma-side integration log (token naming conventions, plugin behavior quirks).

> **Read [`../CLAUDE.md`](../CLAUDE.md) first.** It covers the whole project — the app, the Figma
> template it feeds, the Demo Day deck, active constraints, and the app↔Figma divergences. This
> file is only the code-level detail.

## Commands

```bash
npm run dev     # start dev server (localhost:3000)
npm run build   # production build
npm run start   # run production build
npm run lint    # next lint
```

There is no test suite configured in this repo.

> **`npm` is frozen — do not run `npm install`, `npm update` or `npm audit fix`.** See
> [`../CLAUDE.md`](../CLAUDE.md) §2 for why (Shai-Hulud supply-chain incident, Aug 2026). The
> protection *is* the fact that nothing has been installed since before the incident window.

> **Never run `npm run build` while the dev server is running.** Both write to `.next/` and
> collide; the symptom is a `MODULE_NOT_FOUND` that looks like a CSS failure but isn't. Recovery:
> kill the dev server, `rm -rf .next`, restart.

### Environment variables (`.env.local`)

- `GEMINI_API_KEY` — Google Generative AI key. If unset, [route.ts](src/app/api/generate/route.ts) silently
  falls back to a deterministic mock generator (`generateMockTokens`) instead of calling Gemini — useful for
  working on UI/export flow without burning API calls.
- `DATABASE_URL` — Postgres connection string (Railway). Required for save/load project history; without it the
  `/api/save-project` and `/api/projects` routes will throw.

## Architecture

This is a single-page Next.js 14 App Router application. Most UI/state lives in one file:
[src/app/page.tsx](src/app/page.tsx) (~1000 lines) — a single `Home` component driving a 4-screen state machine
(`screen: "input" | "loading" | "results" | "error"`) with no client-side routing between screens. When making
changes here, search for the relevant `useState`/`handle*` function rather than assuming a component
decomposition exists.

**Edit `page.tsx` by line index, not by text match.** It has repeated markup patterns; text-based replacements
have broken the JSX twice. Run `npx tsc --noEmit` after editing.

### The two CSS variable layers (most important rule in the codebase)

[globals.css](src/app/globals.css) defines two independent sets of custom properties:

- `--ui-*` — the app's own chrome. Static, never changes.
- `--tk-*` — the **generated tokens**, injected at runtime from state on every generation.

The preview may read **only** `--tk-*`. If a preview component reads a `--ui-*` or a literal hex, it stops
re-theming and the product silently lies about what it produced.

Two files enforce this split:

- [src/lib/previewComponents.tsx](src/lib/previewComponents.tsx) — the 16 preview components as a single
  `PREVIEW_COMPONENTS` array plus `WebsitePreview`. Adding a component to the preview means adding an entry
  here; there is no repeated markup in the page.
- [src/lib/derive.ts](src/lib/derive.ts) — **display-only** derivations (alert washes, their readable text
  colors, alert borders) and `deriveDisplay()`, the single state→CSS bridge that produces the `--tk-*` map.
  Nothing computed here is a system token and **nothing here reaches the exported JSON**.

### Generation pipeline

1. User fills brand inputs in the `input` screen (existing brand: primary/secondary color + font; or new brand:
   free-text description) and picks a shape preset (`sharp` / `soft` / `rounded` / `full`).
2. `handleGenerate` in [page.tsx](src/app/page.tsx) POSTs to `/api/generate` ([route.ts](src/app/api/generate/route.ts)).
3. The route builds a strict Spanish-language prompt instructing Gemini to return **only** W3C DTCG-shaped JSON
   (`$value`/`$type` keys) with fixed rules: derived color roles, fixed semantic colors (success/warning/error
   are hardcoded hex, never generated), and a fixed radius mapping per `shapePreset` (also duplicated as
   `SHAPE_PRESETS` in the mock generator — keep both in sync if the preset mapping ever changes).
4. It tries Gemini model names in order — `gemini-3.1-flash-lite`, `gemini-3.5-flash`, `gemini-2.5-flash`,
   `gemini-3-flash` — falling back to the next on failure. **The order is by daily quota, not model size:**
   the free tier allows 20 requests/day per model except flash-lite, which allows 500. Putting flash-lite first
   cut latency from ~18s to ~2.3s. Note `gemini-3-flash` returns 404 (wrong identifier — finding the real one is
   backlog); it sits last so it costs no latency. Models that return 429 are collected in `rateLimited` and
   reported to the client instead of degrading silently.
   If all models fail or the JSON fails to parse, it falls back to `generateMockTokens` **and sets
   `isMock: true`** — an earlier version hardcoded `isMock: false` on the parse-failure path, so mock output was
   presented as real AI output. Keep that honest.
5. Every path (real or mock) is passed through `validateAndFixContrast` in
   [colorUtils.ts](src/app/api/generate/colorUtils.ts), which recomputes WCAG contrast ratios server-side for the
   primary/secondary/surface text-background pairs, regardless of what the model returned. This — not the prompt —
   is the actual source of truth for AA compliance.

   **What it actually changes: the text colour, never the brand colour.** For each failing pair it tries white
   text, then black text, and keeps whichever passes. There is a third branch that would darken the background if
   both failed, but it is **dead code**: brute-forced against 140,608 colours, no background exists where white
   and black both fail 4.5:1 (worst case `#4b7d87` at 4.58:1). Don't describe this function as "it corrects the
   colour" — it doesn't, and the demo script depends on that distinction.
6. The results screen renders live previews and offers JSON export (`handleExportJSON`, browser-side
   `Blob`/anchor download of the raw token JSON) and Figma-plugin-compatible token naming.

### Auth and persistence (Railway/Postgres)

- Auth is a minimal username/password-over-Postgres scheme with **plaintext password comparison** in
  [login/route.ts](src/app/api/auth/login/route.ts) (`WHERE username = $1 AND password = $2`) and an unsigned
  JSON session cookie (`{id, username}`). Because the cookie carries no signature, a client can forge one — this
  is internal-tool-grade auth, not intended to guard sensitive data.
- [src/lib/session.ts](src/lib/session.ts) `getSessionUser(req)` is the single place that parses and validates
  that cookie. Every route that touches per-user data must go through it and return 401 when it yields `null` —
  don't re-parse the cookie inline.
- [src/lib/db.ts](src/lib/db.ts) exports a shared `pg.Pool` (SSL with `rejectUnauthorized: false`, matching
  Railway's managed Postgres cert setup).
- Saved design systems live in a single `design_systems` table (`project_name`, `brand_inputs`, `tokens` as JSON
  blobs, `created_at`, `user_id`) — see [save-project/route.ts](src/app/api/save-project/route.ts) (insert) and
  [projects/route.ts](src/app/api/projects/route.ts) (list, `force-dynamic`/`revalidate: 0` to avoid stale reads
  after a save). Both require a session and scope every row to `user_id`, so history is per-user. Rows predating
  the scoping change have `user_id = NULL` and are therefore invisible to every user by design.

### Stray root-level files

`login-route.ts`, `logout-route.ts`, `me-route.ts` at the repo root are near-duplicates of the real routes under
`src/app/api/auth/*/route.ts` (kept from an earlier stray-file build failure, see git history: "fix: remove
stray file causing build failure"). They are not imported by Next.js (routing is filesystem-based under `src/app`)
and are tracked in git but otherwise dead — don't confuse them with the live route files when editing auth logic.

### Fonts

[src/lib/googleFonts.ts](src/lib/googleFonts.ts) holds a fixed list of ~50 Google Fonts for the UI's searchable
font dropdown, plus `loadGoogleFont()` which injects a `<link>` tag at runtime to preview a font without a build-time
import. Only 4 fonts (`Plus Jakarta Sans`, `Inter`, `Poppins`, `DM Sans`) are wired into `tailwind.config.ts`
`fontFamily` and are the ones Gemini is instructed to choose from for "Marca Nueva" — the rest of the list is
preview-only and not guaranteed to render consistently across the exported tokens.
