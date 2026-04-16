# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev       # Start dev server (binds 0.0.0.0:3000, accessible on LAN)
npm run build     # Production build
npm run lint      # ESLint
```

No test suite is configured.

## Environment

Copy `.env.local` (not committed) and set at least one:

```
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GOOGLE_GENERATIVE_AI_API_KEY=
```

The app reads these only on the server. The `/api/product-photos/available` route exposes which providers have keys configured (without revealing the keys).

## Architecture

This is a **Next.js 16 App Router** project using TypeScript, Tailwind CSS v4, and React 19.

### Module structure

Each product feature lives under a paired `app/modules/<name>/` (UI) and `lib/modules/<name>/` (pure logic) directory. API routes are at `app/api/<name>/`.

Currently there is one module: **product-photos** — generates SEO-friendly filenames and alt texts for product images using a vision AI model.

### AI provider abstraction

`lib/ai/` contains the provider layer:

- `types.ts` — shared types (`ProviderId`, `ProviderInfo`, `ModelOption`, `ProductImageAgentResponse`, etc.)
- `registry.ts` — static model catalog; reads env vars to report which providers have keys
- `runProductImageAgent.ts` — provider-agnostic entry point; dispatches to `providers/openai.ts`, `providers/anthropic.ts`, or `providers/google.ts`
- `productImageResponse.ts` — Zod schema for the structured JSON the AI must return: `{ images: [{ index, filename, alts: [{ alt }] }] }`
- `providers/*.ts` — each file creates a client and calls the corresponding SDK

### Request flow (product-photos)

1. Client (`ProductPhotosClient.tsx`) collects images (local files as base64, or URLs extracted from a product page).
2. `POST /api/product-photos/process` — validates with Zod, fetches URL-based images server-side, compresses all images with `sharp` (`lib/modules/product-photos/compress.ts`: max 1536px long edge, JPEG 82 quality), then calls `runProductImageAgent`.
3. `POST /api/product-photos/extract` — fetches a product page URL, parses `<img>` tags with cheerio, sorts by image size descending (`sortImageUrlsBySize.ts`).
4. `GET /api/product-photos/available` — returns provider availability and live model lists (OpenAI and Anthropic models are fetched dynamically from their APIs).

### Client-side settings persistence

`ProductPhotosClient.tsx` persists `{ systemPrompt, provider, model }` to `localStorage` under key `seo-assistant-product-photos-settings`. It handles migration from two legacy keys (`seo-assistant-product-alt-prompt`, `seo-assistant-remember-prompt`).

### Adding a new module

1. Create `lib/modules/<name>/` for pure server-side logic.
2. Create `app/modules/<name>/page.tsx` and `layout.tsx` for the UI.
3. Create `app/api/<name>/` routes.
4. Add a link card to `app/page.tsx`.
