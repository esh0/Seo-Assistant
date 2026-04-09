import { NextResponse } from "next/server";
import { z } from "zod";
import { extractImageUrlsFromHtml } from "@/lib/modules/product-photos/extractImagesFromHtml";
import { extractProductTextFromHtml } from "@/lib/modules/product-photos/extractProductTextFromHtml";
import { sortImageUrlsBySizeDescending } from "@/lib/modules/product-photos/sortImageUrlsBySize";
import { assertPublicHttpUrl } from "@/lib/url";

const bodySchema = z.object({
  url: z.string().url(),
  contentSelectors: z.array(z.string().max(500)).max(50).optional(),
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
