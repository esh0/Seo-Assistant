import type { ModelOption } from "./types";
import { isOpenAiChatTextModelId } from "./openaiTextModels";

/**
 * Modele z obsługą obrazów w Chat Completions (image_url / multimodal).
 * Bazuje na znanych rodzinach OpenAI; nie obejmuje np. czysto tekstowych gpt-3.5 ani o1/o3 bez wizji.
 */
export function isOpenAiVisionModelId(id: string): boolean {
  if (!isOpenAiChatTextModelId(id)) return false;
  const lower = id.toLowerCase();

  if (lower.startsWith("gpt-3.5") || lower.startsWith("gpt-3")) return false;

  // Snapshoty gpt-4 bez „o” (np. gpt-4-0613) — bez multimodalnego obrazu w chacie
  if (/^gpt-4-0[0-9]{3}/.test(lower)) return false;

  if (lower.includes("gpt-4o")) return true;
  if (lower.includes("gpt-4-turbo")) return true;
  if (lower.includes("gpt-4.1")) return true;
  if (lower.includes("gpt-5")) return true;
  if (lower.includes("chatgpt-4o")) return true;

  // Seria o4+ — często multimodal; o1/o3 w chacie bez obrazów
  if (/^o4/.test(lower)) return true;

  return false;
}

export async function fetchOpenAiVisionModelOptions(): Promise<ModelOption[] | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  const res = await fetch("https://api.openai.com/v1/models", {
    headers: { Authorization: `Bearer ${key}` },
    next: { revalidate: 3600 },
  });

  if (!res.ok) return null;

  const json = (await res.json()) as { data?: { id: string }[] };
  const ids = (json.data ?? [])
    .map((m) => m.id)
    .filter(isOpenAiVisionModelId)
    .sort((a, b) => a.localeCompare(b));

  if (!ids.length) return null;

  return ids.map((id) => ({ id, label: `${id} (wizja)` }));
}
