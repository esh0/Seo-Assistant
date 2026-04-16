/**
 * Część modeli OpenAI w Chat Completions wymaga `max_completion_tokens`
 * zamiast `max_tokens` (komunikat 400 o nieobsługiwanym parametrze).
 */
export function openAiUsesMaxCompletionTokens(model: string): boolean {
  const id = model.toLowerCase();
  if (/^o[0-9]/.test(id)) return true;
  if (id.startsWith("gpt-5")) return true;
  if (id.includes("gpt-4.1")) return true;
  return false;
}

/** Jeden z dwóch parametrów limitu — zgodnie z wymaganiami modelu. */
export function openAiCompletionLimitParam(
  model: string,
  limit: number
): { max_tokens: number } | { max_completion_tokens: number } {
  if (openAiUsesMaxCompletionTokens(model)) {
    return { max_completion_tokens: limit };
  }
  return { max_tokens: limit };
}
