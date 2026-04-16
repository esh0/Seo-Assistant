import OpenAI from "openai";
import { openAiCompletionLimitParam } from "../openaiCompletionLimit";
import { parseJsonFromModelText } from "../parseJson";
import {
  buildProductImageUserText,
  type ProductImageUserContextOptions,
} from "../productImageUserContext";
import type { ProductImageAgentResponse } from "../productImageResponse";
import { productImageAgentResponseSchema } from "../productImageResponse";

export function createOpenAIClient(apiKey: string) {
  return new OpenAI({ apiKey });
}

type OpenAIClient = InstanceType<typeof OpenAI>;

/** Jedno wywołanie: strona (URL w tekście) + wiele obrazów → JSON z images[]. */
export async function openaiRunProductImageAgent(
  client: OpenAIClient,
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

  console.log("\n=== OpenAI request ===");
  console.log("[system]\n" + systemPrompt);
  console.log("[user text]\n" + userText);
  console.log(`[images] ${images.length} szt., model: ${model}`);
  console.log(`[productText length] ${extractedProductText?.length ?? 0} znaków`);
  console.log("======================\n");
  const userContent: OpenAI.ChatCompletionContentPart[] = [
    { type: "text", text: userText },
    ...images.map(
      (img) =>
        ({
          type: "image_url",
          image_url: { url: `data:${img.mime};base64,${img.base64}` },
        }) satisfies OpenAI.ChatCompletionContentPart
    ),
  ];

  const completion = await client.chat.completions.create({
    model,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ],
    ...openAiCompletionLimitParam(model, maxOutputTokens),
  });
  const text = completion.choices[0]?.message?.content ?? "";
  const raw = parseJsonFromModelText(text);
  return productImageAgentResponseSchema.parse(raw);
}
