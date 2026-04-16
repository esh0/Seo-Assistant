import { GoogleGenerativeAI } from "@google/generative-ai";
import { parseJsonFromModelText } from "../parseJson";
import {
  buildProductImageUserText,
  type ProductImageUserContextOptions,
} from "../productImageUserContext";
import type { ProductImageAgentResponse } from "../productImageResponse";
import { productImageAgentResponseSchema } from "../productImageResponse";

export function createGoogleClient(apiKey: string) {
  return new GoogleGenerativeAI(apiKey);
}

type GoogleClient = InstanceType<typeof GoogleGenerativeAI>;

export async function googleRunProductImageAgent(
  genAI: GoogleClient,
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
  const m = genAI.getGenerativeModel({
    model,
    systemInstruction: `${systemPrompt}\n\nZwracaj wyłącznie poprawny JSON.`,
    generationConfig: { maxOutputTokens },
  });
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: userText },
    ...images.map((img) => ({
      inlineData: { mimeType: img.mime, data: img.base64 },
    })),
  ];
  const result = await m.generateContent(parts);
  const text = result.response.text();
  const raw = parseJsonFromModelText(text);
  return productImageAgentResponseSchema.parse(raw);
}
