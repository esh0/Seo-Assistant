import type { ModelOption } from "./types";

type AnthropicModelRow = {
  id: string;
  display_name?: string;
  capabilities?: {
    image_input?: { supported?: boolean };
  };
};

type AnthropicModelsJson = { data?: AnthropicModelRow[] };

function supportsVision(m: AnthropicModelRow): boolean {
  const s = m.capabilities?.image_input?.supported;
  if (s === true) return true;
  if (s === false) return false;
  // Starsze odpowiedzi API bez pełnego obiektu capabilities — heurystyka dla rodziny Claude 4+
  if (/^claude-(sonnet|opus|haiku)-4/.test(m.id)) return true;
  return false;
}

/**
 * Lista modeli z obsługą obrazów z API Anthropic (GET /v1/models).
 * Przy braku klucza lub błędzie zwraca null — wtedy użyj statycznej listy z rejestru.
 */
export async function fetchAnthropicVisionModelOptions(): Promise<ModelOption[] | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;

  const res = await fetch("https://api.anthropic.com/v1/models?limit=100", {
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    cache: "no-store",
  });

  if (!res.ok) return null;

  const json = (await res.json()) as AnthropicModelsJson;
  const rows = (json.data ?? []).filter(supportsVision);
  if (!rows.length) return null;

  const sorted = [...rows].sort((a, b) => a.id.localeCompare(b.id));
  return sorted.map((m) => ({
    id: m.id,
    label: m.display_name?.trim() ? `${m.display_name} (${m.id})` : m.id,
  }));
}
