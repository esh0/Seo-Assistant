import { NextResponse } from "next/server";
import { z } from "zod";
import { runProductImageAgent, type AiSecrets } from "@/lib/ai/runProductImageAgent";
import type { ProviderId } from "@/lib/ai/types";
import { compressForAI } from "@/lib/modules/product-photos/compress";
import { assertPublicHttpUrl } from "@/lib/url";

const providerEnum = z.enum(["openai", "anthropic", "google"]);

const bodySchema = z.object({
  systemPrompt: z.string().min(1),
  pageUrl: z.union([z.string().url(), z.literal("")]).optional(),
  /** Opcjonalny kontekst tekstowy (produkt, marka, cechy) — dla agenta gdy brak URL lub jako uzupełnienie. */
  additionalDescription: z.string().max(16_000).optional(),
  /** Tekst produktu wyciągnięty ze strony przez /extract. */
  productText: z.string().max(12_000).optional(),
  provider: providerEnum,
  model: z.string().min(1),
  items: z
    .array(
      z.discriminatedUnion("kind", [
        z.object({
          kind: z.literal("base64"),
          base64: z.string().min(1),
          mimeType: z.string().min(1),
        }),
        z.object({
          kind: z.literal("url"),
          url: z.string().url(),
        }),
      ])
    )
    .min(1)
    .max(12),
  generateProductDescription: z.boolean().optional(),
  generateProductTitle: z.boolean().optional(),
  referenceProductDescriptions: z.array(z.string().max(12_000)).max(5).optional(),
});

const MAX_FETCH = 12 * 1024 * 1024;

async function bufferFromItem(
  item: z.infer<typeof bodySchema>["items"][number]
): Promise<Buffer> {
  if (item.kind === "base64") {
    return Buffer.from(item.base64, "base64");
  }
  const u = assertPublicHttpUrl(item.url);
  const res = await fetch(u.href, {
    redirect: "follow",
    headers: { "User-Agent": "SEO-Assistant/1.0" },
  });
  if (!res.ok) throw new Error(`Nie pobrano obrazu (${res.status})`);
  const ct = res.headers.get("content-type") ?? "";
  if (!ct.startsWith("image/")) {
    throw new Error("URL nie prowadzi do pliku graficznego");
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_FETCH) throw new Error("Obraz jest zbyt duży");
  return buf;
}

function secretsFromEnv(): AiSecrets {
  return {
    openai: process.env.OPENAI_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
    google: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  };
}

function assertProviderKey(provider: ProviderId, secrets: AiSecrets) {
  if (provider === "openai" && !secrets.openai) throw new Error("Brak OPENAI_API_KEY");
  if (provider === "anthropic" && !secrets.anthropic) throw new Error("Brak ANTHROPIC_API_KEY");
  if (provider === "google" && !secrets.google) throw new Error("Brak GOOGLE_GENERATIVE_AI_API_KEY");
}

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = bodySchema.parse(json);
    const secrets = secretsFromEnv();

    assertProviderKey(parsed.provider as ProviderId, secrets);

    const compressed: Array<{ base64: string; mime: string }> = [];
    for (const item of parsed.items) {
      const rawBuf = await bufferFromItem(item);
      const c = await compressForAI(rawBuf);
      compressed.push({ base64: c.base64, mime: c.mime });
    }

    const pageUrlRaw = parsed.pageUrl?.trim();
    const pageUrl = pageUrlRaw && pageUrlRaw.length > 0 ? pageUrlRaw : undefined;

    const additionalRaw = parsed.additionalDescription?.trim();
    const additionalDescription =
      additionalRaw && additionalRaw.length > 0 ? additionalRaw : undefined;

    const productTextRaw = parsed.productText?.trim();
    const productText = productTextRaw && productTextRaw.length > 0 ? productTextRaw : undefined;

    const generateProductDescription = parsed.generateProductDescription === true;
    const generateProductTitle = parsed.generateProductTitle === true;
    const referenceProductDescriptions = (parsed.referenceProductDescriptions ?? [])
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 5);

    const agentOptions =
      generateProductDescription || generateProductTitle
        ? {
            ...(generateProductDescription
              ? {
                  generateProductDescription: true as const,
                  referenceProductDescriptions:
                    referenceProductDescriptions.length > 0
                      ? referenceProductDescriptions
                      : undefined,
                }
              : {}),
            ...(generateProductTitle ? { generateProductTitle: true as const } : {}),
          }
        : undefined;

    const result = await runProductImageAgent(
      secrets,
      parsed.provider as ProviderId,
      parsed.model,
      parsed.systemPrompt,
      pageUrl,
      compressed,
      additionalDescription,
      productText,
      agentOptions
    );

    return NextResponse.json({ result });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    }
    const msg = e instanceof Error ? e.message : "Błąd";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
