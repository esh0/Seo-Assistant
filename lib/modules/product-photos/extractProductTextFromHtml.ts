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

  // Custom selectors: try each, collect all non-empty results.
  // If any selector yields content, return immediately (skip heuristics).
  if (customSelectors.length > 0) {
    const customParts: string[] = [];
    for (const sel of customSelectors) {
      try {
        const parts: string[] = [];
        $(sel).each((_, el) => {
          const clone = $(el).clone();
          clone.find("div,p,li,td,th,tr,h1,h2,h3,h4,h5,h6,br").after(" ");
          const t = clone.text().replace(/\s+/g, " ").trim();
          if (t.length > 3) parts.push(t);
        });
        console.log(`[extractProductText] selector "${sel}": ${parts.length} element(s), ${parts.reduce((n, s) => n + s.length, 0)} chars`, parts);
        customParts.push(...parts);
      } catch (err) {
        console.warn(`[extractProductText] invalid selector "${sel}":`, err);
      }
    }
    if (customParts.length > 0) {
      const combined = customParts.join("\n");
      return collapseWhitespace(combined).slice(0, MAX_CHARS);
    }
    console.log("[extractProductText] no custom selector matched — falling back to heuristics");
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
