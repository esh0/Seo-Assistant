# Custom Content Selectors — Design Spec

**Date:** 2026-04-09  
**Status:** Approved

## Problem

`extractProductTextFromHtml` uses generic heuristics (JSON-LD, meta tags, platform-specific class patterns) to extract product text. For known shops, the user knows exactly which DOM elements contain the relevant data. The current logic can miss or dilute that data with noise.

## Solution

Allow users to define a list of CSS selectors in global settings. When any selector matches content on a page, the custom selectors are used as the sole data source. If none match, the existing logic runs as fallback.

## Scope

- Global settings (not per-domain) — per-domain presets are a future iteration
- CSS selectors (not just IDs) — full cheerio selector support
- Additive: all matching selectors are combined, not first-match-wins

---

## Architecture

### 1. Data & Persistence

New field added to the existing `seo-assistant-product-photos-settings` localStorage object:

```ts
{
  systemPrompt: string;
  provider: ProviderId;
  model: string;
  contentSelectors: string[];   // NEW
}
```

**Migration:** If `contentSelectors` is absent on read, treat as `[]`. No breaking change.

---

### 2. Extraction Logic (`extractProductTextFromHtml`)

**File:** `lib/modules/product-photos/extractProductTextFromHtml.ts`

New signature:

```ts
export function extractProductTextFromHtml(
  html: string,
  customSelectors: string[] = []
): string
```

**Flow:**

1. If `customSelectors` is non-empty, iterate through each selector via cheerio.
2. Collect text from all selectors that return non-empty content.
3. If any text was collected → return combined result (skip existing logic entirely).
4. If nothing collected → fall through to existing logic unchanged.

**Error handling:** Invalid CSS selector syntax is caught and silently skipped — extraction continues with remaining selectors and/or fallback.

**Consistency:** Custom selector output passes through the same `collapseWhitespace` and 6000-char limit as the existing path.

---

### 3. API (`POST /api/product-photos/extract`)

**File:** `app/api/product-photos/extract/route.ts`

Extended request body:

```ts
{ url: string; contentSelectors?: string[] }
```

`contentSelectors` is optional — absence treated as `[]`. Zero breaking change for existing callers.

The route passes `contentSelectors` directly to `extractProductTextFromHtml`. No other changes.

---

### 4. Client (`ProductPhotosClient.tsx`)

- New state: `contentSelectors: string[]`, persisted as part of settings object.
- Included in the `extract` API call payload.
- UI control: `<textarea>` in the settings panel (below systemPrompt/provider/model), one selector per line.
  - Conversion: `textarea value = contentSelectors.join("\n")`, on change: `split("\n").filter(Boolean)`.
  - Empty textarea = `[]` = fallback active.
- Label: "Selektory treści produktu"
- Helper text: "CSS selektory elementów z treścią produktu (jeden na linię). Jeśli któryś zwróci tekst, domyślna analiza strony jest pomijana."

---

## Error Handling

| Scenario | Behavior |
|----------|----------|
| Invalid CSS selector syntax | Silently skipped, others still run |
| All selectors match but return whitespace only | Treated as no match → fallback |
| Empty `contentSelectors` array | Fallback always active |
| Selector matches noisy container | 6000-char limit + whitespace collapse apply |

---

## Out of Scope

- Per-domain selector presets (future)
- Live "test selectors" UI showing match counts per selector (future)
- Server-side selector validation or sanitization beyond try/catch
