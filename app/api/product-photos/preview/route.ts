import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { assertPublicHttpUrl } from "@/lib/url";

const MAX_INPUT = 8 * 1024 * 1024;
const THUMB_MAX = 200;

/** Miniatura po stronie serwera (fallback gdy bezpośredni URL blokuje hotlink). */
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) {
    return NextResponse.json({ error: "Brak parametru url" }, { status: 400 });
  }
  try {
    const u = assertPublicHttpUrl(url);
    const res = await fetch(u.href, {
      redirect: "follow",
      headers: {
        "User-Agent": "SEO-Assistant/1.0 (+preview)",
        Accept: "image/*,*/*",
      },
    });
    if (!res.ok) {
      return NextResponse.json({ error: `HTTP ${res.status}` }, { status: 502 });
    }
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.startsWith("image/")) {
      return NextResponse.json({ error: "To nie jest obraz" }, { status: 400 });
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_INPUT) {
      return NextResponse.json({ error: "Obraz zbyt duży" }, { status: 400 });
    }
    const out = await sharp(buf)
      .resize(THUMB_MAX, THUMB_MAX, { fit: "inside" })
      .jpeg({ quality: 78, mozjpeg: true })
      .toBuffer();

    return new NextResponse(new Uint8Array(out), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Błąd";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
