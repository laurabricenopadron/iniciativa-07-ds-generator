# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Iniciativa 07 — Generador de Design Systems con IA (Baufest, Programa AI · DxD). A Next.js app that takes brand
inputs (colors, font, shape preset, or a free-text brand description) and generates a complete design system —
color roles, typography scale, and corner-radius tokens — enforcing WCAG AA contrast, exported as W3C DTCG JSON
tokens for import into Figma via the "Design Tokens Manager" plugin. See [README.md](README.md) for the product
pitch and [Bitacora_Implementacion_Figma_Template.md](Bitacora_Implementacion_Figma_Template.md) for the
Figma-side integration log (token naming conventions, plugin behavior quirks).

## Commands

```bash
npm run dev     # start dev server (localhost:3000)
npm run build   # production build
npm run start   # run production build
npm run lint    # next lint
```

There is no test suite configured in this repo.

### Environment variables (`.env.local`)

- `GEMINI_API_KEY` — Google Generative AI key. If unset, [route.ts](src/app/api/generate/route.ts) silently
  falls back to a deterministic mock generator (`generateMockTokens`) instead of calling Gemini — useful for
  working on UI/export flow without burning API calls.
- `DATABASE_URL` — Postgres connection string (Railway). Required for save/load project history; without it the
  `/api/save-project` and `/api/projects` routes will throw.

## Architecture

This is a single-page Next.js 14 App Router application. Almost all UI/state lives in one file:
[src/app/page.tsx](src/app/page.tsx) (~1900 lines) — a single `Home` component driving a 4-screen state machine
(`screen: "input" | "loading" | "results" | "error"`) with no client-side routing between screens. When making
changes here, search for the relevant `useState`/`handle*` function rather than assuming a component
decomposition exists.

### Generation pipeline

1. User fills brand inputs in the `input` screen (existing brand: primary/secondary color + font; or new brand:
   free-text description) and picks a shape preset (`sharp` / `soft` / `rounded` / `full`).
2. `handleGenerate` in [page.tsx](src/app/page.tsx) POSTs to `/api/generate` ([route.ts](src/app/api/generate/route.ts)).
3. The route builds a strict Spanish-language prompt instructing Gemini to return **only** W3C DTCG-shaped JSON
   (`$value`/`$type` keys) with fixed rules: derived color roles, fixed semantic colors (success/warning/error
   are hardcoded hex, never generated), and a fixed radius mapping per `shapePreset` (also duplicated as
   `SHAPE_PRESETS` in the mock generator — keep both in sync if the preset mapping ever changes).
4. It tries multiple Gemini model names in order (`gemini-3.5-flash`, `gemini-3-flash`, `gemini-3.1-flash-lite`),
   falling back to the next on failure, and falls back to `generateMockTokens` if all models fail or the JSON
   response fails to parse.
5. Every path (real or mock) is passed through `validateAndFixContrast` in
   [colorUtils.ts](src/app/api/generate/colorUtils.ts), which recomputes WCAG contrast ratios for the
   primary/secondary/surface text-background pairs server-side and *overwrites* colors that fail 4.5:1 — first
   trying pure white/black text, then iteratively darkening the background — regardless of what the model
   returned. This is the actual source of truth for AA compliance, not the prompt.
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
