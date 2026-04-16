import { assertPublicHttpUrl } from "@/lib/url";

const HEAD_TIMEOUT_MS = 8000;
const CONCURRENCY = 8;

async function headContentLength(imageUrl: string): Promise<number> {
  try {
    const u = assertPublicHttpUrl(imageUrl);
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), HEAD_TIMEOUT_MS);
    const res = await fetch(u.href, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "SEO-Assistant/1.0 (+sort)",
        Accept: "image/*,*/*",
      },
    });
    clearTimeout(t);
    if (!res.ok) return 0;
    const cl = res.headers.get("content-length");
    if (!cl) return 0;
    const n = parseInt(cl, 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

/** Równoległe HEAD z limitem współbieżności; sort malejąco po rozmiarze. */
export async function sortImageUrlsBySizeDescending(urls: string[]): Promise<string[]> {
  if (urls.length <= 1) return urls;

  const sizes = new Map<string, number>();
  const unique = [...new Set(urls)];

  for (let i = 0; i < unique.length; i += CONCURRENCY) {
    const batch = unique.slice(i, i + CONCURRENCY);
    const lens = await Promise.all(batch.map((u) => headContentLength(u)));
    batch.forEach((u, j) => sizes.set(u, lens[j] ?? 0));
  }

  return [...unique].sort((a, b) => (sizes.get(b) ?? 0) - (sizes.get(a) ?? 0));
}
