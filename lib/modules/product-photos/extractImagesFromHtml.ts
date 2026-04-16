import * as cheerio from "cheerio";
import type { Element } from "domhandler";

const SKIP_SUBSTR = [
  "favicon",
  "sprite",
  "pixel",
  "tracking",
  "1x1",
  "spacer",
  "blank",
  "loader",
  "placeholder",
];

function isLikelyProductImage(src: string): boolean {
  const s = src.toLowerCase();
  if (SKIP_SUBSTR.some((x) => s.includes(x))) return false;
  if (s.endsWith(".svg")) return false;
  return /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(s) || /\/cdn|\/img|\/image|product|upload/i.test(s);
}

function absolutize(baseUrl: string, href: string): string | null {
  try {
    return new URL(href, baseUrl).href;
  } catch {
    return null;
  }
}

export function extractImageUrlsFromHtml(html: string, pageUrl: string): string[] {
  const $ = cheerio.load(html);
  const seen = new Set<string>();
  const out: string[] = [];

  $("img[src], img[data-src]").each((_, el: Element) => {
    const $el = $(el);
    const src = $el.attr("src") || $el.attr("data-src");
    if (!src) return;
    const abs = absolutize(pageUrl, src.trim());
    if (!abs || seen.has(abs)) return;
    if (!isLikelyProductImage(abs)) return;
    seen.add(abs);
    out.push(abs);
  });

  $("source[srcset]").each((_, el: Element) => {
    const srcset = $(el).attr("srcset");
    if (!srcset) return;
    for (const part of srcset.split(",")) {
      const url = part.trim().split(/\s+/)[0];
      if (!url) continue;
      const abs = absolutize(pageUrl, url);
      if (!abs || seen.has(abs)) continue;
      if (!isLikelyProductImage(abs)) continue;
      seen.add(abs);
      out.push(abs);
    }
  });

  return out;
}
