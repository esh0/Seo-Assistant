import Anthropic from "@anthropic-ai/sdk";
import { parseJsonFromModelText } from "../parseJson";
import {
  buildProductImageUserText,
  type ProductImageUserContextOptions,
} from "../productImageUserContext";
import type { ProductImageAgentResponse } from "../productImageResponse";
import { productImageAgentResponseSchema } from "../productImageResponse";

function mediaType(mime: string): "image/jpeg" | "image/png" | "image/gif" | "image/webp" {
  if (mime === "image/png" || mime === "image/gif" || mime === "image/webp") return mime;
  return "image/jpeg";
}

export function createAnthropicClient(apiKey: string) {
  return new Anthropic({ apiKey });
}

type AnthropicClient = InstanceType<typeof Anthropic>;

function textFromContentBlocks(content: { type: string; text?: string }[]): string {
  return content
    .filter((b): b is { type: "text"; text: string } => b.type === "text")
    .map((b) => b.text)
    .join("\n");
}

export async function anthropicRunProductImageAgent(
  client: AnthropicClient,
  model: string,
  systemPrompt: string,
  pageUrl: string | undefined,
  images: Array<{ base64: string; mime: string }>,
  additionalDescription?: string,
  extractedProductText?: string,
  contextOptions?: ProductImageUserContextOptions,
  maxOutputTokens = 4096
): Promise<ProductImageAgentResponse> {
  const userText = buildProductImageUserText(
    pageUrl,
    images.length,
    additionalDescription,
    extractedProductText,
    contextOptions
  );
  const content: Anthropic.Messages.ContentBlockParam[] = [
    { type: "text", text: userText },
    ...images.map(
      (img) =>
        ({
          type: "image",
          source: {
            type: "base64",
            media_type: mediaType(img.mime),
            data: img.base64,
          },
        }) satisfies Anthropic.Messages.ImageBlockParam
    ),
  ];

  const msg = await client.messages.create({
    model,
    max_tokens: maxOutputTokens,
    system: `${systemPrompt}\n\nZwracaj wyłącznie poprawny JSON bez komentarzy poza JSON.`,
    messages: [{ role: "user", content }],
  });
  const text = textFromContentBlocks(msg.content as { type: string; text?: string }[]);
  const raw = parseJsonFromModelText(text);
  return productImageAgentResponseSchema.parse(raw);
}
