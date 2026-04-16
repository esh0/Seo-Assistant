import type { ModelOption, ProviderId, ProviderInfo } from "./types";

type ProviderDef = {
  name: string;
  models: ModelOption[];
};

const defs: Record<ProviderId, ProviderDef> = {
  openai: {
    name: "OpenAI",
    models: [
      { id: "gpt-4o-mini", label: "gpt-4o-mini" },
      { id: "gpt-4o", label: "gpt-4o" },
    ],
  },
  anthropic: {
    name: "Anthropic",
    models: [
      { id: "claude-sonnet-4-6", label: "Claude Sonnet 4.6" },
      { id: "claude-haiku-4-5", label: "Claude Haiku 4.5" },
    ],
  },
  google: {
    name: "Google Gemini",
    models: [
      { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
      { id: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
    ],
  },
};

function hasKeyFor(provider: ProviderId): boolean {
  switch (provider) {
    case "openai":
      return Boolean(process.env.OPENAI_API_KEY);
    case "anthropic":
      return Boolean(process.env.ANTHROPIC_API_KEY);
    case "google":
      return Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
    default:
      return false;
  }
}

export function getProviderInfos(): ProviderInfo[] {
  return (Object.keys(defs) as ProviderId[]).map((id) => ({
    id,
    name: defs[id].name,
    hasKey: hasKeyFor(id),
    models: defs[id].models,
  }));
}

export function defaultModelSelection(): { provider: ProviderId; model: string } {
  if (hasKeyFor("openai")) return { provider: "openai", model: "gpt-4o-mini" };
  if (hasKeyFor("anthropic")) return { provider: "anthropic", model: "claude-sonnet-4-6" };
  if (hasKeyFor("google")) return { provider: "google", model: "gemini-2.0-flash" };
  return { provider: "openai", model: "gpt-4o-mini" };
}
