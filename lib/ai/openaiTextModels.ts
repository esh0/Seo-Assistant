import type { ModelOption } from "./types";

/**
 * Wyklucza modele nieobsługiwane przez POST /v1/chat/completions
 * (embeddingi, audio, legacy /v1/completions itd.).
 */
export function isOpenAiChatTextModelId(id: string): boolean {
  const lower = id.toLowerCase();

  if (
    /embedding|text-search|text_similarity|moderation|whisper|tts|dall-e|davinci|babbage|curie|ada|realtime|transcribe|gpt-image|sora|omni-moderation|code-search|search-api|audio|speech|video|image-generation|playground|instruct-/.test(
      lower
    )
  ) {
    return false;
  }

  // Legacy /v1/completions (np. gpt-3.5-turbo-instruct) — mają prefix gpt- ale nie są chat
  if (/-instruct$/i.test(id)) return false;

  // Warianty search/realtime pod innym API — często nie są zwykłym chatem
  if (/-search-preview$/i.test(id) || /-search-api$/i.test(id)) return false;

  if (lower.startsWith("ft:")) return true;

  if (/^(gpt-|chatgpt-)/.test(id)) return true;

  if (/^o[0-9]/.test(id)) return true;

  return false;
}

/** Pobiera identyfikatory modeli z API OpenAI i zwraca opcje do selecta (tekst SEO). */
export async function fetchOpenAiTextModelOptions(): Promise<ModelOption[] | null> {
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
    .filter(isOpenAiChatTextModelId)
    .sort((a, b) => a.localeCompare(b));

  if (!ids.length) return null;

  return ids.map((id) => ({ id, label: id }));
}
