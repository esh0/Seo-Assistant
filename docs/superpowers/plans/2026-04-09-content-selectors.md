# Custom Content Selectors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow users to define CSS selectors in settings; when any selector matches content on a product page, use those results instead of the generic extraction heuristics.

**Architecture:** Add `customSelectors: string[]` to the existing localStorage settings object. Pass selectors through the extract API route into `extractProductTextFromHtml`, which tries them first and falls back to the current logic if none return content. Add a textarea in the settings panel to manage selectors.

**Tech Stack:** TypeScript, Next.js App Router, cheerio (already used in extraction), React state + localStorage

---

## File Map

| File | Change |
|------|--------|
| `lib/modules/product-photos/extractProductTextFromHtml.ts` | Add `customSelectors` param and early-exit path |
| `app/api/product-photos/extract/route.ts` | Accept optional `contentSelectors` in body, pass to extractor |
| `app/modules/product-photos/ProductPhotosClient.tsx` | Add `contentSelectors` state, persist to localStorage, pass to API, render textarea in settings |

---

## Task 1: Update `extractProductTextFromHtml` to accept custom selectors

**Files:**
- Modify: `lib/modules/product-photos/extractProductTextFromHtml.ts`

- [ ] **Step 1: Add the `customSelectors` parameter and early-exit logic**

Replace the function signature and add the custom selector block at the top of the function body, before the existing `parts` array logic:

```ts
export function extractProductTextFromHtml(
  html: string,
  customSelectors: string[] = []
): string {
  const $ = cheerio.load(html);

  // Custom selectors: try each, collect all non-empty results.
  // If any selector yields content, return immediately (skip heuristics).
  if (customSelectors.length > 0) {
    const customParts: string[] = [];
    for (const sel of customSelectors) {
      try {
        $(sel).each((_, el) => {
          const t = $(el).text().replace(/\s+/g, " ").trim();
          if (t.length > 0) customParts.push(t);
        });
      } catch {
        // invalid CSS selector — silently skip
      }
    }
    if (customParts.length > 0) {
      const combined = customParts.join("\n");
      return collapseWhitespace(combined).slice(0, MAX_CHARS);
    }
  }

  const parts: string[] = [];
  // ... rest of existing function unchanged
```

The full updated file (existing logic intact below the new block):

```ts
import * as cheerio from "cheerio";

const MAX_CHARS = 6000;

const REMOVE_SELECTORS = [
  "script",
  "style",
  "noscript",
  "iframe",
  "svg",
  "nav",
  "header",
  "footer",
  "[id*='same-series']",
  "[id*='related']",
  "[id*='similar']",
  "[id*='upsell']",
  "[id*='crosssell']",
  "[class*='same-series']",
  "[class*='related']",
  "[class*='similar']",
  "[class*='recommend']",
  "[class*='upsell']",
  "[class*='crosssell']",
  "[class*='cookie']",
  "[id*='cookie']",
  "[class*='popup']",
  "[id*='popup']",
  "[class*='modal']",
  "[id*='modal']",
  "[class*='banner']",
  "[class*='newsletter']",
  "[class*='social']",
  "[class*='share']",
  "[class*='breadcrumb']",
  "[class*='review']",
  "[id*='review']",
  "[class*='opinion']",
  "[id*='opinion']",
  "[class*='cart']",
  "[class*='basket']",
  "[class*='wishlist']",
  "[class*='search']",
  "[id*='search']",
  "[class*='login']",
  "[class*='account']",
  "[class*='menu']",
].join(", ");

const PRODUCT_CONTENT_SELECTORS = [
  "[itemprop='name']",
  "[itemprop='brand']",
  "[itemprop='description']",
  "[itemprop='sku']",
  "[itemprop='model']",
  "#more_info_sheets",
  "#more_info_tabs",
  ".idTabs",
  ".product-features",
  "#product-features",
  ".product_extra_fields",
  "[class*='specification']",
  "[id*='specification']",
  "[class*='parameters']",
  "[id*='parameters']",
  "[class*='features']",
  "[id*='features']",
  "[class*='tabs-content']",
  "[id*='tab-content']",
  "[id*='product-tab']",
  ".product-description",
  "#product-description",
  ".product_description",
  ".rte",
  "#description",
  ".description",
  "[class*='product-desc']",
  "[id*='product-desc']",
  "[class*='productDescription']",
  "[id*='productDescription']",
  "h1",
  "h2",
];

function collapseWhitespace(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .filter((line, i, arr) => arr.indexOf(line) === i)
    .join("\n");
}

export function extractProductTextFromHtml(
  html: string,
  customSelectors: string[] = []
): string {
  const $ = cheerio.load(html);

  if (customSelectors.length > 0) {
    const customParts: string[] = [];
    for (const sel of customSelectors) {
      try {
        $(sel).each((_, el) => {
          const t = $(el).text().replace(/\s+/g, " ").trim();
          if (t.length > 0) customParts.push(t);
        });
      } catch {
        // invalid CSS selector — silently skip
      }
    }
    if (customParts.length > 0) {
      const combined = customParts.join("\n");
      return collapseWhitespace(combined).slice(0, MAX_CHARS);
    }
  }

  const parts: string[] = [];

  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const json = JSON.parse($(el).text());
      const items = Array.isArray(json) ? json : [json];
      for (const item of items) {
        if (item["@type"] === "Product") {
          const lines = [
            item.name && `Nazwa: ${item.name}`,
            item.brand?.name && `Marka: ${item.brand.name}`,
            item.model && `Model: ${item.model}`,
            item.sku && `SKU: ${item.sku}`,
            item.description && `Opis: ${item.description}`,
          ].filter(Boolean) as string[];
          if (lines.length) parts.push(lines.join("\n"));
        }
      }
    } catch {
      // ignoruj nieparsowalne JSON
    }
  });

  const metaDesc = $('meta[name="description"]').attr("content")?.trim();
  if (metaDesc) parts.push(metaDesc);

  const ogTitle = $('meta[property="og:title"]').attr("content")?.trim();
  if (ogTitle) parts.push(ogTitle);

  const ogDesc = $('meta[property="og:description"]').attr("content")?.trim();
  if (ogDesc) parts.push(ogDesc);

  const title = $("title").first().text().trim();
  if (title) parts.push(title);

  $(REMOVE_SELECTORS).remove();

  for (const sel of PRODUCT_CONTENT_SELECTORS) {
    $(sel).each((_, el) => {
      const t = $(el).text().replace(/\s+/g, " ").trim();
      if (t.length > 20) parts.push(t);
    });
  }

  const combined = parts.join("\n");
  const final = collapseWhitespace(combined);
  return final.slice(0, MAX_CHARS);
}
```

- [ ] **Step 2: Verify the build compiles**

```bash
cd "/Users/I543168/SEO Assistant" && npm run build 2>&1 | tail -20
```

Expected: no TypeScript errors related to `extractProductTextFromHtml`.

- [ ] **Step 3: Commit**

```bash
cd "/Users/I543168/SEO Assistant" && git add lib/modules/product-photos/extractProductTextFromHtml.ts && git commit -m "feat: add customSelectors param to extractProductTextFromHtml"
```

---

## Task 2: Update extract API route to accept and pass `contentSelectors`

**Files:**
- Modify: `app/api/product-photos/extract/route.ts`

- [ ] **Step 1: Extend the Zod schema and pass `contentSelectors` to extractor**

```ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { extractImageUrlsFromHtml } from "@/lib/modules/product-photos/extractImagesFromHtml";
import { extractProductTextFromHtml } from "@/lib/modules/product-photos/extractProductTextFromHtml";
import { sortImageUrlsBySizeDescending } from "@/lib/modules/product-photos/sortImageUrlsBySize";
import { assertPublicHttpUrl } from "@/lib/url";

const bodySchema = z.object({
  url: z.string().url(),
  contentSelectors: z.array(z.string()).optional(),
});

const MAX_HTML = 3_000_000;

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const { url, contentSelectors = [] } = bodySchema.parse(json);
    const u = assertPublicHttpUrl(url);

    const res = await fetch(u.href, {
      redirect: "follow",
      headers: {
        "User-Agent": "SEO-Assistant/1.0 (+https://vercel.com)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: `Serwer zwrócił ${res.status}` },
        { status: 502 }
      );
    }
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("text/html") && !ct.includes("application/xhtml")) {
      return NextResponse.json(
        { error: "URL nie zwraca HTML (spodziewano strony produktu)" },
        { status: 400 }
      );
    }
    const html = await res.text();
    if (html.length > MAX_HTML) {
      return NextResponse.json({ error: "Strona jest zbyt duża do analizy" }, { status: 400 });
    }
    const raw = extractImageUrlsFromHtml(html, u.href);
    const images = await sortImageUrlsBySizeDescending(raw);
    const productText = extractProductTextFromHtml(html, contentSelectors);
    return NextResponse.json({ images, productText });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Błąd";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
```

- [ ] **Step 2: Verify the build compiles**

```bash
cd "/Users/I543168/SEO Assistant" && npm run build 2>&1 | tail -20
```

Expected: no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd "/Users/I543168/SEO Assistant" && git add app/api/product-photos/extract/route.ts && git commit -m "feat: pass contentSelectors from extract API to extractor"
```

---

## Task 3: Client — state, persistence, API call

**Files:**
- Modify: `app/modules/product-photos/ProductPhotosClient.tsx`

This task has three sub-steps: type, state+persistence, API call. All in one commit.

- [ ] **Step 1: Add `contentSelectors` to `SavedProductPhotosSettings` type**

Find the type definition (around line 18) and add the new field:

```ts
type SavedProductPhotosSettings = {
  systemPrompt: string;
  provider: ProviderId;
  model: string;
  defaultMainPhotoPath: string;
  contentSelectors: string[];
};
```

- [ ] **Step 2: Read `contentSelectors` in `loadMergedSettings`**

In `loadMergedSettings` (around line 25), after the existing field reads, add:

```ts
if (Array.isArray(j.contentSelectors) && j.contentSelectors.every((x) => typeof x === "string")) {
  out.contentSelectors = j.contentSelectors;
}
```

The full updated `loadMergedSettings` function:

```ts
function loadMergedSettings(): Partial<SavedProductPhotosSettings> | null {
  try {
    const raw = localStorage.getItem(LS_SETTINGS);
    if (raw) {
      const j = JSON.parse(raw) as Record<string, unknown>;
      const out: Partial<SavedProductPhotosSettings> = {};
      if (typeof j.systemPrompt === "string") out.systemPrompt = j.systemPrompt;
      if (j.provider === "openai" || j.provider === "anthropic" || j.provider === "google") {
        out.provider = j.provider;
      }
      if (typeof j.model === "string") out.model = j.model;
      if (typeof j.defaultMainPhotoPath === "string") out.defaultMainPhotoPath = j.defaultMainPhotoPath;
      if (Array.isArray(j.contentSelectors) && j.contentSelectors.every((x) => typeof x === "string")) {
        out.contentSelectors = j.contentSelectors as string[];
      }
      if (Object.keys(out).length > 0) return out;
    }
    const legacyRemember = localStorage.getItem(LS_REMEMBER_LEGACY) === "1";
    const legacyPrompt = localStorage.getItem(LS_PROMPT_LEGACY);
    if (legacyRemember && typeof legacyPrompt === "string" && legacyPrompt.length > 0) {
      return { systemPrompt: legacyPrompt };
    }
  } catch {
    /* ignore */
  }
  return null;
}
```

- [ ] **Step 3: Add `contentSelectors` state variable**

After the `systemPrompt` state line (around line 146), add:

```ts
const [contentSelectors, setContentSelectors] = useState<string[]>([]);
```

- [ ] **Step 4: Hydrate `contentSelectors` from saved settings**

In the hydration `useEffect` (around line 200), after `if (saved?.systemPrompt)` block, add:

```ts
if (Array.isArray(saved?.contentSelectors)) {
  setContentSelectors(saved.contentSelectors);
}
```

- [ ] **Step 5: Persist `contentSelectors` in the save `useEffect`**

In the save `useEffect` (around line 257), update the payload and dependency array:

```ts
useEffect(() => {
  if (!settingsHydratedRef.current) return;
  try {
    const payload: SavedProductPhotosSettings = {
      systemPrompt,
      provider,
      model,
      defaultMainPhotoPath,
      contentSelectors,
    };
    localStorage.setItem(LS_SETTINGS, JSON.stringify(payload));
    clearLegacySettingsKeys();
  } catch {
    /* ignore */
  }
}, [systemPrompt, provider, model, defaultMainPhotoPath, contentSelectors]);
```

- [ ] **Step 6: Pass `contentSelectors` in `runExtract` fetch call**

In `runExtract` (around line 389), update the `fetch` body:

```ts
body: JSON.stringify({ url: pageUrl, contentSelectors }),
```

- [ ] **Step 7: Verify the build compiles**

```bash
cd "/Users/I543168/SEO Assistant" && npm run build 2>&1 | tail -20
```

Expected: no TypeScript errors.

- [ ] **Step 8: Commit**

```bash
cd "/Users/I543168/SEO Assistant" && git add app/modules/product-photos/ProductPhotosClient.tsx && git commit -m "feat: add contentSelectors state, persistence and API wiring"
```

---

## Task 4: Client — settings UI textarea

**Files:**
- Modify: `app/modules/product-photos/ProductPhotosClient.tsx`

- [ ] **Step 1: Add textarea for content selectors in the settings section**

In the settings `<section>` (around line 713), add a new `<div>` block after the `defaultMainPhotoPath` input block (around line 788) and before the `systemPrompt` textarea:

```tsx
<div className="flex flex-col gap-1.5">
  <label
    htmlFor="settings-content-selectors"
    className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
  >
    Selektory treści produktu
  </label>
  <p className="text-xs text-zinc-500 dark:text-zinc-400">
    CSS selektory elementów z treścią produktu (jeden na linię). Jeśli któryś zwróci tekst, domyślna analiza strony jest pomijana.
  </p>
  <textarea
    id="settings-content-selectors"
    className="min-h-[80px] rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-xs leading-relaxed dark:border-zinc-700 dark:bg-zinc-950"
    placeholder={"#product-description\n.product-features\n[data-testid=\"specs\"]"}
    value={contentSelectors.join("\n")}
    onChange={(e) =>
      setContentSelectors(e.target.value.split("\n").filter((s) => s.trim().length > 0))
    }
  />
</div>
```

- [ ] **Step 2: Verify the build and dev server**

```bash
cd "/Users/I543168/SEO Assistant" && npm run build 2>&1 | tail -20
```

Expected: clean build, no errors.

- [ ] **Step 3: Manual smoke test**

Start dev server (`npm run dev`), open the app, go to settings panel:
1. Textarea "Selektory treści produktu" is visible below "Domyślna ścieżka zdjęć głównych".
2. Type `#product-description` — close and reopen page — value is persisted.
3. Clear the textarea — extract from a URL still works (fallback active).
4. Enter a valid selector that exists on a test page — extracted text should come only from that element.

- [ ] **Step 4: Commit**

```bash
cd "/Users/I543168/SEO Assistant" && git add app/modules/product-photos/ProductPhotosClient.tsx && git commit -m "feat: add content selectors textarea to settings panel"
```
