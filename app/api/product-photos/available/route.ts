import { loadEnvConfig } from "@next/env";
import { NextResponse } from "next/server";
import { fetchAnthropicVisionModelOptions } from "@/lib/ai/anthropicVisionModels";
import { fetchOpenAiVisionModelOptions } from "@/lib/ai/openaiVisionModels";
import { getProviderInfos } from "@/lib/ai/registry";

loadEnvConfig(process.cwd());

export const dynamic = "force-dynamic";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function GET() {
  const providers = getProviderInfos();
  const openaiStatic = providers.find((p) => p.id === "openai");

  let openaiModels = await fetchOpenAiVisionModelOptions();
  if (!openaiModels?.length) {
    openaiModels = openaiStatic?.models ?? [];
  }

  const anthropicStatic = providers.find((p) => p.id === "anthropic");
  let anthropicModels = await fetchAnthropicVisionModelOptions();
  if (!anthropicModels?.length) {
    anthropicModels = anthropicStatic?.models ?? [];
  }

  return NextResponse.json(
    { providers, openaiModels, anthropicModels },
    { headers: noStoreHeaders }
  );
}
