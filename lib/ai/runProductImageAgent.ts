import { APPEND_PRODUCT_DESCRIPTION_SYSTEM } from "@/lib/prompts/productDescriptionAppend";
import { APPEND_PRODUCT_TITLE_SYSTEM } from "@/lib/prompts/productTitleAppend";
import type { ProviderId } from "./types";
import type { ProductImageAgentResponse } from "./productImageResponse";
import type { ProductImageUserContextOptions } from "./productImageUserContext";
import {
  createAnthropicClient,
  anthropicRunProductImageAgent,
} from "./providers/anthropic";
import { createOpenAIClient, openaiRunProductImageAgent } from "./providers/openai";
import { createGoogleClient, googleRunProductImageAgent } from "./providers/google";

export type AiSecrets = {
  openai?: string;
  anthropic?: string;
  google?: string;
};

export type RunProductImageAgentOptions = ProductImageUserContextOptions;

export async function runProductImageAgent(
  secrets: AiSecrets,
  provider: ProviderId,
  model: string,
  systemPrompt: string,
  pageUrl: string | undefined,
  compressedImages: Array<{ base64: string; mime: string }>,
  additionalDescription?: string,
  extractedProductText?: string,
  agentOptions?: RunProductImageAgentOptions
): Promise<ProductImageAgentResponse> {
  if (!compressedImages.length) {
    throw new Error("Brak zdjęć do analizy");
  }
  const generateDesc = agentOptions?.generateProductDescription === true;
  const generateTitle = agentOptions?.generateProductTitle === true;
  const effectiveSystem =
    systemPrompt +
    (generateDesc ? APPEND_PRODUCT_DESCRIPTION_SYSTEM : "") +
    (generateTitle ? APPEND_PRODUCT_TITLE_SYSTEM : "");
  const maxOut = generateDesc || generateTitle ? 8192 : 4096;

  if (provider === "openai") {
    if (!secrets.openai) throw new Error("Brak OPENAI_API_KEY");
    const client = createOpenAIClient(secrets.openai);
    return openaiRunProductImageAgent(
      client,
      model,
      effectiveSystem,
      pageUrl,
      compressedImages,
      additionalDescription,
      extractedProductText,
      agentOptions,
      maxOut
    );
  }
  if (provider === "anthropic") {
    if (!secrets.anthropic) throw new Error("Brak ANTHROPIC_API_KEY");
    const client = createAnthropicClient(secrets.anthropic);
    return anthropicRunProductImageAgent(
      client,
      model,
      effectiveSystem,
      pageUrl,
      compressedImages,
      additionalDescription,
      extractedProductText,
      agentOptions,
      maxOut
    );
  }
  if (provider === "google") {
    if (!secrets.google) throw new Error("Brak GOOGLE_GENERATIVE_AI_API_KEY");
    const client = createGoogleClient(secrets.google);
    return googleRunProductImageAgent(
      client,
      model,
      effectiveSystem,
      pageUrl,
      compressedImages,
      additionalDescription,
      extractedProductText,
      agentOptions,
      maxOut
    );
  }
  throw new Error("Nieznany provider");
}
