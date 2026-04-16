export type ProviderId = "openai" | "anthropic" | "google";

export type PipelineMode = "single" | "twoStep";

export type ImageItemInput =
  | { kind: "base64"; base64: string; mimeType: string }
  | { kind: "url"; url: string };

export type ProcessResultItem = {
  filenameSuggested: string;
  alts: string[];
  error?: string;
};

export type VisionDescribeJson = {
  visualDescription: string;
  visibleDetails?: string[];
  categoryGuess?: string;
  angle?: string;
};

export type SeoJson = {
  filenameSuggested: string;
  alts: string[];
};

export type ModelOption = {
  id: string;
  label: string;
};

export type ProviderInfo = {
  id: ProviderId;
  name: string;
  hasKey: boolean;
  models: ModelOption[];
};
