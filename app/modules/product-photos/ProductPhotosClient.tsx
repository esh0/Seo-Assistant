"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExtractedUrlCard } from "./ExtractedUrlCard";
import { LocalFileCard } from "./LocalFileCard";
import { DEFAULT_PRODUCT_ALT_SYSTEM_PROMPT } from "@/lib/prompts/defaultProductAltPrompt";
import type { ModelOption, ProviderId, ProviderInfo } from "@/lib/ai/types";
import type { ProductImageAgentResponse } from "@/lib/ai/productImageResponse";

const LS_SETTINGS = "seo-assistant-product-photos-settings";
/** @deprecated — migracja z wcześniejszej wersji */
const LS_PROMPT_LEGACY = "seo-assistant-product-alt-prompt";
/** @deprecated */
const LS_REMEMBER_LEGACY = "seo-assistant-remember-prompt";

type SavedProductPhotosSettings = {
  systemPrompt: string;
  provider: ProviderId;
  model: string;
  defaultMainPhotoPath: string;
  contentSelectorsRaw: string;
  generateProductTitle: boolean;
};

function loadMergedSettings(): Partial<SavedProductPhotosSettings> | null {
  try {
    const raw = localStorage.getItem(LS_SETTINGS);
    if (raw) {
      const j = JSON.parse(raw) as Record<string, unknown>;
      const out: Partial<SavedProductPhotosSettings> = {};
      if (typeof j.systemPrompt === "string") out.systemPrompt = j.systemPrompt;
      if (j.provider === "openai" || j.provider === "anthropic" || j.provider === "google") {
        out.provider = j.provider;
      }
      if (typeof j.model === "string") out.model = j.model;
      if (typeof j.defaultMainPhotoPath === "string") out.defaultMainPhotoPath = j.defaultMainPhotoPath;
      if (typeof j.contentSelectorsRaw === "string") {
        out.contentSelectorsRaw = j.contentSelectorsRaw;
      }
      if (typeof j.generateProductTitle === "boolean") {
        out.generateProductTitle = j.generateProductTitle;
      }
      if (Object.keys(out).length > 0) return out;
    }
    const legacyRemember = localStorage.getItem(LS_REMEMBER_LEGACY) === "1";
    const legacyPrompt = localStorage.getItem(LS_PROMPT_LEGACY);
    if (legacyRemember && typeof legacyPrompt === "string" && legacyPrompt.length > 0) {
      return { systemPrompt: legacyPrompt };
    }
  } catch {
    /* ignore */
  }
  return null;
}

function clearLegacySettingsKeys() {
  try {
    localStorage.removeItem(LS_PROMPT_LEGACY);
    localStorage.removeItem(LS_REMEMBER_LEGACY);
  } catch {
    /* ignore */
  }
}

/** Lista do UI zanim przyjdzie odpowiedź z API (np. incognito / wolna sieć) — bez `hasKey` z serwera */
const STATIC_PROVIDERS: ProviderInfo[] = [
  {
    id: "openai",
    name: "OpenAI",
    hasKey: false,
    models: [
      { id: "gpt-4o-mini", label: "gpt-4o-mini" },
      { id: "gpt-4o", label: "gpt-4o" },
    ],
  },
  {
    id: "anthropic",
    name: "Anthropic",
    hasKey: false,
    models: [
      { id: "claude-sonnet-4-6", label: "Claude Sonnet 4.6" },
      { id: "claude-haiku-4-5", label: "Claude Haiku 4.5" },
    ],
  },
  {
    id: "google",
    name: "Google Gemini",
    hasKey: false,
    models: [
      { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
      { id: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
    ],
  },
];

/** Wybrane zdjęcia do generowania (stan wewnętrzny). */
type PickedImage = {
  id: string;
  kind: "file" | "url";
  file?: File;
  preview?: string;
  url?: string;
  selected: boolean;
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const data = r.result as string;
      const parts = data.split(",");
      resolve(parts[1] ?? "");
    };
    r.onerror = () => reject(new Error("Odczyt pliku nie powiódł się"));
    r.readAsDataURL(file);
  });
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Siatka miniaturek z ograniczeniem do ~2 wierszy wysokości; nadmiar przewijany w pionie. */
function ThumbGridScrollable({ children }: { children: ReactNode }) {
  return (
    <div className="max-h-[min(22rem,50vh)] overflow-y-auto rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8">{children}</div>
    </div>
  );
}

/** Kilka przykładowych opisów oddziel linią zawierającą wyłącznie --- (nowa linia przed i po). */
function splitReferenceProductDescriptions(raw: string): string[] {
  return raw
    .split(/\n---\n/g)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);
}

export function ProductPhotosClient() {
  const [providers, setProviders] = useState<ProviderInfo[] | null>(null);
  const [openaiModels, setOpenaiModels] = useState<ModelOption[] | null>(null);
  const [anthropicModels, setAnthropicModels] = useState<ModelOption[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [pageUrl, setPageUrl] = useState("");
  /** Fragment URL zdjęć ze strony — dopasowane miniatury trafiają do „Wybrane” (zapis w Ustawieniach). */
  const [defaultMainPhotoPath, setDefaultMainPhotoPath] = useState("");
  const [additionalDescription, setAdditionalDescription] = useState("");
  const [referenceProductDescriptionsRaw, setReferenceProductDescriptionsRaw] = useState("");
  const [generateProductDescription, setGenerateProductDescription] = useState(false);
  const [generateProductTitle, setGenerateProductTitle] = useState(false);
  const [extractedProductText, setExtractedProductText] = useState("");
  const [extracting, setExtracting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [picked, setPicked] = useState<PickedImage[]>([]);

  const [provider, setProvider] = useState<ProviderId>("openai");
  const [model, setModel] = useState("gpt-4o-mini");

  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_PRODUCT_ALT_SYSTEM_PROMPT);
  const [contentSelectorsRaw, setContentSelectorsRaw] = useState("");
  const contentSelectors = contentSelectorsRaw.split("\n").filter((s) => s.trim().length > 0);

  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ProductImageAgentResponse | null>(null);
  const [lastSentItems, setLastSentItems] = useState<PickedImage[]>([]);
  const [processErr, setProcessErr] = useState<string | null>(null);
  /** Czy ostatnie „Generuj” prosiło o proposedProductDescription (do komunikatu ostrzegawczego). */
  const [lastRunRequestedDescription, setLastRunRequestedDescription] = useState(false);
  /** Czy ostatnie „Generuj” prosiło o proposedProductTitle (do komunikatu ostrzegawczego). */
  const [lastRunRequestedTitle, setLastRunRequestedTitle] = useState(false);

  const resultSectionRef = useRef<HTMLElement | null>(null);
  const settingsHydratedRef = useRef(false);
  /** Inkrementowany przy „Nowy” — odrzuca późne odpowiedzi z poprzedniej sesji. */
  const sessionRef = useRef(0);

  const startNewSession = useCallback(() => {
    sessionRef.current += 1;
    setPicked((q) => {
      for (const item of q) {
        if (item.kind === "file" && item.preview) URL.revokeObjectURL(item.preview);
      }
      return [];
    });
    setPageUrl("");
    setAdditionalDescription("");
    setReferenceProductDescriptionsRaw("");
    setGenerateProductDescription(false);
    setGenerateProductTitle(false);
    setExtractedProductText("");
    setResult(null);
    setLastSentItems([]);
    setProcessErr(null);
    setLastRunRequestedDescription(false);
    setLastRunRequestedTitle(false);
    setExtracting(false);
    setProcessing(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  useEffect(() => {
    const url = `${window.location.origin}/api/product-photos/available`;
    fetch(url, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        setProviders(data.providers as ProviderInfo[]);
        if (Array.isArray(data.openaiModels) && data.openaiModels.length > 0) {
          setOpenaiModels(data.openaiModels as ModelOption[]);
        } else {
          setOpenaiModels(null);
        }
        if (Array.isArray(data.anthropicModels) && data.anthropicModels.length > 0) {
          setAnthropicModels(data.anthropicModels as ModelOption[]);
        } else {
          setAnthropicModels(null);
        }
      })
      .catch(() => {
        setLoadErr("Nie udało się pobrać konfiguracji providerów");
        setProviders(STATIC_PROVIDERS);
      });
  }, []);

  useEffect(() => {
    if (providers === null || settingsHydratedRef.current) return;

    const first = providers.find((p) => p.hasKey) ?? providers[0];
    if (!first) return;

    const modelsForProvider = (pid: ProviderId) => {
      const p = providers.find((x) => x.id === pid);
      if (!p) return [];
      if (pid === "openai" && openaiModels?.length) return openaiModels;
      if (pid === "anthropic" && anthropicModels?.length) return anthropicModels;
      return p.models;
    };

    const applyDefaultProviderModel = () => {
      setProvider(first.id);
      const models = modelsForProvider(first.id);
      const id =
        first.id === "openai"
          ? models.find((m) => m.id === "gpt-4o-mini")?.id ?? models[0]?.id ?? first.id
          : first.id === "anthropic"
            ? models.find((m) => m.id === "claude-sonnet-4-6")?.id ?? models[0]?.id ?? first.id
            : models[0]?.id ?? first.id;
      setModel(id);
    };

    try {
      const saved = loadMergedSettings();
      if (saved?.systemPrompt) setSystemPrompt(saved.systemPrompt);
      if (typeof saved?.contentSelectorsRaw === "string") {
        setContentSelectorsRaw(saved.contentSelectorsRaw);
      }
      if (typeof saved?.defaultMainPhotoPath === "string") {
        setDefaultMainPhotoPath(saved.defaultMainPhotoPath);
      }
      if (typeof saved?.generateProductTitle === "boolean") {
        setGenerateProductTitle(saved.generateProductTitle);
      }

      const wantProvider =
        saved?.provider && providers.find((p) => p.id === saved.provider);
      const p = wantProvider ?? first;
      if (p) {
        setProvider(p.id);
        const models = modelsForProvider(p.id);
        const ids = new Set(models.map((m) => m.id));
        const m =
          saved?.model && ids.has(saved.model)
            ? saved.model
            : p.id === "openai"
              ? models.find((x) => x.id === "gpt-4o-mini")?.id ?? models[0]?.id ?? p.id
              : p.id === "anthropic"
                ? models.find((x) => x.id === "claude-sonnet-4-6")?.id ?? models[0]?.id ?? p.id
                : models[0]?.id ?? p.id;
        setModel(m);
      }
    } catch {
      applyDefaultProviderModel();
    }

    settingsHydratedRef.current = true;
  }, [providers, openaiModels, anthropicModels]);

  useEffect(() => {
    if (!settingsHydratedRef.current) return;
    try {
      const payload: SavedProductPhotosSettings = {
        systemPrompt,
        provider,
        model,
        defaultMainPhotoPath,
        contentSelectorsRaw,
        generateProductTitle,
      };
      localStorage.setItem(LS_SETTINGS, JSON.stringify(payload));
      clearLegacySettingsKeys();
    } catch {
      /* ignore */
    }
  }, [systemPrompt, provider, model, defaultMainPhotoPath, contentSelectorsRaw, generateProductTitle]);

  const effectiveProviders = useMemo(
    () => providers ?? STATIC_PROVIDERS,
    [providers]
  );

  const providerInfo = useMemo(
    () => effectiveProviders.find((p) => p.id === provider),
    [effectiveProviders, provider]
  );

  const modelsForSelect = useMemo(() => {
    if (provider === "openai" && openaiModels?.length) {
      return openaiModels;
    }
    if (provider === "anthropic" && anthropicModels?.length) {
      return anthropicModels;
    }
    return providerInfo?.models ?? [];
  }, [provider, openaiModels, anthropicModels, providerInfo]);

  useEffect(() => {
    if (provider !== "openai" || !openaiModels?.length) return;
    const ids = new Set(openaiModels.map((m) => m.id));
    if (!ids.has(model)) {
      const next =
        openaiModels.find((m) => m.id === "gpt-4o-mini")?.id ?? openaiModels[0].id;
      setModel(next);
    }
  }, [provider, openaiModels, model]);

  useEffect(() => {
    if (provider !== "anthropic" || !anthropicModels?.length) return;
    const ids = new Set(anthropicModels.map((m) => m.id));
    if (!ids.has(model)) {
      const next =
        anthropicModels.find((m) => m.id === "claude-sonnet-4-6")?.id ?? anthropicModels[0].id;
      setModel(next);
    }
  }, [provider, anthropicModels, model]);

  const resetSettings = useCallback(() => {
    setSystemPrompt(DEFAULT_PRODUCT_ALT_SYSTEM_PROMPT);
    setDefaultMainPhotoPath("");
    setContentSelectorsRaw("");

    const first = effectiveProviders.find((p) => p.hasKey) ?? effectiveProviders[0];
    if (!first) return;

    setProvider(first.id);

    if (first.id === "openai" && openaiModels?.length) {
      setModel(
        openaiModels.find((m) => m.id === "gpt-4o-mini")?.id ?? openaiModels[0].id
      );
    } else if (first.id === "anthropic" && anthropicModels?.length) {
      setModel(
        anthropicModels.find((m) => m.id === "claude-sonnet-4-6")?.id ?? anthropicModels[0].id
      );
    } else if (first.models[0]) {
      setModel(first.models[0].id);
    }
  }, [effectiveProviders, openaiModels, anthropicModels]);

  useEffect(() => {
    if (!files.length) return;
    const next: PickedImage[] = [];
    for (const f of files) {
      next.push({
        id: uid(),
        kind: "file",
        file: f,
        preview: URL.createObjectURL(f),
        selected: false,
      });
    }
    setPicked((q) => [...q, ...next]);
    setFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [files]);

  /** Auto-zaznacz miniatury ze strony, których URL zawiera wpisaną ścieżkę. */
  useEffect(() => {
    const p = defaultMainPhotoPath.trim();
    if (!p) return;
    setPicked((q) =>
      q.map((item) =>
        item.kind === "url" && item.url?.includes(p)
          ? { ...item, selected: true }
          : item
      )
    );
  }, [defaultMainPhotoPath]);

  /** Po wygenerowaniu przewiń do sekcji Wynik. */
  useEffect(() => {
    if (!result?.images?.length && !result?.proposedProductDescription && !result?.proposedProductTitles?.length) return;
    requestAnimationFrame(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [result]);

  const removePicked = (id: string) => {
    setPicked((q) => {
      const item = q.find((x) => x.id === id);
      if (item?.kind === "file" && item.preview) URL.revokeObjectURL(item.preview);
      return q.filter((x) => x.id !== id);
    });
  };

  const togglePicked = (id: string) => {
    setPicked((q) =>
      q.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const runExtract = async () => {
    const mySession = sessionRef.current;
    setExtracting(true);
    try {
      const res = await fetch("/api/product-photos/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: pageUrl, contentSelectors }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Błąd ekstrakcji");
      if (sessionRef.current !== mySession) return;
      const images = (data.images as string[]) ?? [];
      setExtractedProductText(data.productText ?? "");
      setPicked((q) => {
        const existing = new Set(
          q.filter((x) => x.kind === "url" && x.url).map((x) => x.url as string)
        );
        const pathTrim = defaultMainPhotoPath.trim();
        const toAdd: PickedImage[] = [];
        for (const u of images) {
          if (existing.has(u)) continue;
          existing.add(u);
          toAdd.push({
            id: uid(),
            kind: "url",
            url: u,
            selected: pathTrim.length > 0 && u.includes(pathTrim),
          });
        }
        return [...q, ...toAdd];
      });
    } catch (e) {
      if (sessionRef.current === mySession) {
        alert(e instanceof Error ? e.message : "Błąd");
      }
    } finally {
      if (sessionRef.current === mySession) setExtracting(false);
    }
  };

  const runProcess = async () => {
    const mySession = sessionRef.current;
    setProcessErr(null);
    setResult(null);
    setLastSentItems([]);
    setLastRunRequestedDescription(generateProductDescription);
    setLastRunRequestedTitle(generateProductTitle);
    const selected = picked.filter((q) => q.selected);
    if (!selected.length) {
      setProcessErr("Dodaj co najmniej jedno zdjęcie do sekcji „Wybrane zdjęcia”.");
      return;
    }
    setProcessing(true);
    try {
      const items: Array<
        { kind: "base64"; base64: string; mimeType: string } | { kind: "url"; url: string }
      > = [];
      for (const q of selected) {
        if (q.kind === "url" && q.url) {
          items.push({ kind: "url", url: q.url });
        } else if (q.kind === "file" && q.file) {
          const base64 = await fileToBase64(q.file);
          items.push({
            kind: "base64",
            base64,
            mimeType: q.file.type || "image/jpeg",
          });
        }
      }

      const referenceBlocks = splitReferenceProductDescriptions(referenceProductDescriptionsRaw);

      const res = await fetch("/api/product-photos/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemPrompt,
          pageUrl: pageUrl.trim() || undefined,
          additionalDescription: additionalDescription.trim() || undefined,
          productText: extractedProductText.trim() || undefined,
          provider,
          model,
          items,
          ...(generateProductDescription
            ? {
                generateProductDescription: true,
                ...(referenceBlocks.length > 0
                  ? { referenceProductDescriptions: referenceBlocks }
                  : {}),
              }
            : {}),
          ...(generateProductTitle ? { generateProductTitle: true } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "Błąd przetwarzania");
      }
      if (sessionRef.current !== mySession) return;
      setResult(data.result as ProductImageAgentResponse);
      setLastSentItems(selected);
    } catch (e) {
      if (sessionRef.current === mySession) {
        setProcessErr(e instanceof Error ? e.message : "Błąd");
      }
    } finally {
      if (sessionRef.current === mySession) setProcessing(false);
    }
  };

  const anyConfigured = effectiveProviders.some((p) => p.hasKey);
  const selectedProviderHasKey = providerInfo?.hasKey ?? false;

  const urlPicked = useMemo(
    () => picked.filter((x) => x.kind === "url" && x.url),
    [picked]
  );
  const filePicked = useMemo(
    () => picked.filter((x) => x.kind === "file" && x.file && x.preview),
    [picked]
  );
  const selectedPicked = useMemo(() => picked.filter((x) => x.selected), [picked]);
  const urlUnselected = useMemo(
    () => urlPicked.filter((x) => !x.selected),
    [urlPicked]
  );
  const fileUnselected = useMemo(
    () => filePicked.filter((x) => !x.selected),
    [filePicked]
  );

  function thumbForResultRow(imageIndexInResponse: number, indexField?: number) {
    const pos =
      indexField != null && indexField >= 1
        ? indexField - 1
        : imageIndexInResponse;
    const q = lastSentItems[pos];
    if (!q) return null;
    if (q.kind === "file" && q.preview) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={q.preview} alt="" className="h-20 w-20 rounded object-cover" />
      );
    }
    if (q.kind === "url" && q.url) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={q.url}
          alt=""
          className="h-20 w-20 rounded object-cover"
          loading="lazy"
        />
      );
    }
    return (
      <div className="flex h-20 w-20 items-center justify-center rounded bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-900">
        —
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              <Link href="/" className="hover:underline">
                Helper PrestaShop
              </Link>
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Zdjęcia produktowe (SEO)</h1>
          </div>
          <button
            type="button"
            onClick={startNewSession}
            className="shrink-0 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 shadow-sm hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            Nowy
          </button>
        </div>
        <div className="-mx-4 max-w-[100vw] overflow-x-auto px-4 sm:mx-0 sm:max-w-none sm:overflow-visible sm:px-0">
          <p className="whitespace-nowrap text-zinc-600 dark:text-zinc-400">
            Podaj adres strony produktu, wgraj zdjęcia i podaj dodatkowe informacje, a AI Agent wygeneruje ALTy
            i nazwy plików do SEO.
          </p>
        </div>
      </header>

      {loadErr && <p className="text-sm text-red-600">{loadErr}</p>}
      {providers !== null && !anyConfigured && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          Klucze API są wczytywane z pliku <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/80">.env.local</code> na{" "}
          <strong>komputerze, na którym uruchamiasz</strong> <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/80">npm run dev</code>{" "}
          (nie w przeglądarce drugiego urządzenia). Ustaw co najmniej jedną zmienną:{" "}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/80">OPENAI_API_KEY</code>,{" "}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/80">ANTHROPIC_API_KEY</code> lub{" "}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/80">GOOGLE_GENERATIVE_AI_API_KEY</code>.
        </div>
      )}

      <section className="flex flex-col gap-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Produkt</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Podaj adres strony internetowej produktu
          </p>
        </div>
        <input
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          placeholder="https://sklep.pl/produkt/… (adres strony do ekstrakcji obrazów i kontekstu SEO)"
          value={pageUrl}
          onChange={(e) => setPageUrl(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={extracting || !pageUrl.trim()}
            onClick={runExtract}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {extracting ? "Szukam…" : "Wczytaj dane"}
          </button>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/25">
          <h3 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Wybrane zdjęcia
          </h3>
          {selectedPicked.length > 0 ? (
            <div className="mt-3">
              <ThumbGridScrollable>
                {selectedPicked.map((item) =>
                  item.kind === "url" && item.url ? (
                    <ExtractedUrlCard
                      key={item.id}
                      url={item.url}
                      selected={item.selected}
                      onToggle={() => togglePicked(item.id)}
                    />
                  ) : item.kind === "file" && item.file && item.preview ? (
                    <LocalFileCard
                      key={item.id}
                      previewUrl={item.preview}
                      fileName={item.file.name}
                      selected={item.selected}
                      onToggle={() => togglePicked(item.id)}
                    />
                  ) : null
                )}
              </ThumbGridScrollable>
            </div>
          ) : (
            <p className="mt-3 text-sm italic text-zinc-500 dark:text-zinc-500">
              Jeszcze nic nie wybrano — zaznacz miniatury w sekcjach „ze strony” lub „z dysku”.
            </p>
          )}
        </div>

        {urlUnselected.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Wszystkie zdjęcia ze strony</p>
            <ThumbGridScrollable>
              {urlUnselected.map((item) =>
                item.url ? (
                  <ExtractedUrlCard
                    key={item.id}
                    url={item.url}
                    selected={item.selected}
                    onToggle={() => togglePicked(item.id)}
                  />
                ) : null
              )}
            </ThumbGridScrollable>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-label="Wgraj dodatkowe zdjęcia z dysku"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium dark:border-zinc-600 dark:bg-zinc-950"
          >
            Wgraj dodatkowe zdjęcia
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
        </div>

        {fileUnselected.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Zdjęcia z dysku (nie wybrane)</p>
            <ThumbGridScrollable>
              {fileUnselected.map((item) =>
                item.file && item.preview ? (
                  <LocalFileCard
                    key={item.id}
                    previewUrl={item.preview}
                    fileName={item.file.name}
                    selected={item.selected}
                    onToggle={() => togglePicked(item.id)}
                    onRemove={() => removePicked(item.id)}
                  />
                ) : null
              )}
            </ThumbGridScrollable>
          </div>
        ) : null}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Opis dodatkowy
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Opcjonalnie: produkt, marka, cechy, słowa kluczowe. Agent uwzględni to przy ALTach i nazwach plików;
            przy braku adresu URL strony to główny kontekst tekstowy poza zdjęciami.
          </p>
        </div>
        <textarea
          className="min-h-[100px] rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm leading-relaxed dark:border-zinc-700 dark:bg-zinc-950"
          placeholder="np. Skórzany pasek 32 mm, klamra srebrna, kolekcja Classic…"
          value={additionalDescription}
          onChange={(e) => setAdditionalDescription(e.target.value)}
        />
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Propozycja opisu produktu
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Dla nowych produktów: agent może zaproponować opis na podstawie treści strony, zdjęć i — opcjonalnie —
            przykładowych opisów podobnych produktów (wzór stylu, bez kopiowania treści).
          </p>
        </div>
        <label className="flex cursor-pointer items-start gap-2 text-sm text-zinc-800 dark:text-zinc-200">
          <input
            type="checkbox"
            className="mt-1 rounded border-zinc-300"
            checked={generateProductDescription}
            onChange={(e) => setGenerateProductDescription(e.target.checked)}
          />
          <span>Generuj też propozycję opisu produktu (w jednym żądaniu z ALTami)</span>
        </label>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reference-descriptions"
            className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            Przykładowe opisy podobnych produktów (opcjonalnie)
          </label>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Wklej jeden lub kilka opisów. Kolejne oddziel pustą linią oraz linią z samymi trzema myślnikami:{" "}
            <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">---</code>
          </p>
          <textarea
            id="reference-descriptions"
            className="min-h-[120px] rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm leading-relaxed dark:border-zinc-700 dark:bg-zinc-950"
            placeholder={"Opis produktu A…\n---\nOpis produktu B…"}
            value={referenceProductDescriptionsRaw}
            onChange={(e) => setReferenceProductDescriptionsRaw(e.target.value)}
          />
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Propozycja tytułu produktu
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Agent zaproponuje tytuł SEO według schematu: styl + typ + kolor/materiał + model + pomieszczenie + gwint.
          </p>
        </div>
        <label className="flex cursor-pointer items-start gap-2 text-sm text-zinc-800 dark:text-zinc-200">
          <input
            type="checkbox"
            className="mt-1 rounded border-zinc-300"
            checked={generateProductTitle}
            onChange={(e) => setGenerateProductTitle(e.target.checked)}
          />
          <span>Generuj też propozycję tytułu produktu (w jednym żądaniu z ALTami)</span>
        </label>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Ustawienia
          </h2>
          <button
            type="button"
            onClick={resetSettings}
            className="shrink-0 rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            Resetuj ustawienia
          </button>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Dostawca i model</label>
          <div className="flex flex-wrap gap-2 text-sm">
          <select
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-950"
            value={provider}
            onChange={(e) => {
              const id = e.target.value as ProviderId;
              setProvider(id);
              const p = effectiveProviders.find((x) => x.id === id);
              if (id === "openai" && openaiModels?.length) {
                setModel(
                  openaiModels.find((m) => m.id === "gpt-4o-mini")?.id ?? openaiModels[0].id
                );
              } else if (id === "anthropic" && anthropicModels?.length) {
                setModel(
                  anthropicModels.find((m) => m.id === "claude-sonnet-4-6")?.id ??
                    anthropicModels[0].id
                );
              } else if (p?.models[0]) {
                setModel(p.models[0].id);
              }
            }}
          >
            {effectiveProviders.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {!p.hasKey ? " (brak klucza)" : ""}
              </option>
            ))}
          </select>
          <select
            className="min-w-[220px] max-w-full flex-1 rounded-md border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-950"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            {modelsForSelect.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="settings-default-main-photo-path"
            className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            Domyślna ścieżka zdjęć głównych
          </label>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Fragment URL — po wczytaniu danych ze strony pasujące miniatury trafiają automatycznie do
            „Wybrane zdjęcia”.
          </p>
          <input
            id="settings-default-main-photo-path"
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            placeholder="np. /img/p/ lub fragment URL zdjęć głównych"
            value={defaultMainPhotoPath}
            onChange={(e) => setDefaultMainPhotoPath(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="settings-content-selectors"
            className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            Selektory treści produktu
          </label>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            CSS selektory elementów z treścią produktu (jeden na linię). Jeśli któryś zwróci tekst, domyślna analiza strony jest pomijana.
          </p>
          <textarea
            id="settings-content-selectors"
            className="min-h-[80px] rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-xs leading-relaxed dark:border-zinc-700 dark:bg-zinc-950"
            placeholder={`#product-description\n.product-features\n[data-testid="specs"]`}
            value={contentSelectorsRaw}
            onChange={(e) => setContentSelectorsRaw(e.target.value)}
          />
        </div>
        <textarea
          className="min-h-[240px] rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-xs leading-relaxed dark:border-zinc-700 dark:bg-zinc-950"
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
        />
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={
            processing || !picked.some((q) => q.selected) || !selectedProviderHasKey
          }
          onClick={runProcess}
          className="rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-emerald-600"
        >
          {processing ? "Generuję…" : "Generuj"}
        </button>
        {processErr && <span className="text-sm text-red-600">{processErr}</span>}
      </div>

      {result?.images?.length ? (
        <section
          ref={resultSectionRef}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800"
        >
          <h2 className="border-b border-zinc-200 px-4 py-3 text-sm font-medium dark:border-zinc-800">
            Wynik
          </h2>
          {result.proposedProductDescription ? (
            <div className="border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Propozycja opisu produktu
              </p>
              <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                {result.proposedProductDescription}
              </div>
              <CopyButton text={result.proposedProductDescription} className="mt-2" />
            </div>
          ) : lastRunRequestedDescription ? (
            <p className="border-b border-zinc-200 px-4 py-3 text-sm text-amber-800 dark:border-zinc-800 dark:text-amber-200">
              Włączyłeś generowanie opisu, ale model nie zwrócił pola proposedProductDescription — sprawdź odpowiedź lub
              spróbuj ponownie.
            </p>
          ) : null}
          {result.proposedProductTitles?.length ? (
            <div className="border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Propozycje tytułu produktu
              </p>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-zinc-800 dark:text-zinc-200">
                {result.proposedProductTitles.map((t, i) => (
                  <li key={i} className="break-words font-medium">
                    <span>{t.title}</span>
                    <CopyButton text={t.title} className="ml-2" />
                  </li>
                ))}
              </ol>
            </div>
          ) : lastRunRequestedTitle ? (
            <p className="border-b border-zinc-200 px-4 py-3 text-sm text-amber-800 dark:border-zinc-800 dark:text-amber-200">
              Włączyłeś generowanie tytułów, ale model nie zwrócił pola proposedProductTitles — spróbuj ponownie.
            </p>
          ) : null}
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {result.images.map((img, i) => (
              <li
                key={i}
                className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-start sm:gap-6"
              >
                <div className="shrink-0">{thumbForResultRow(i, img.index)}</div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                      Proponowana nazwa
                    </p>
                    <div className="mt-1 max-w-full">
                      <code className="break-all text-sm text-zinc-800 dark:text-zinc-200">
                        {img.filename}
                      </code>
                      <CopyButton text={img.filename} className="ml-2 align-baseline" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">ALTy</p>
                    <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-zinc-800 dark:text-zinc-200">
                      {img.alts.map((a, j) => (
                        <li key={j} className="break-words">
                          <span>{a.alt}</span>
                          <CopyButton text={a.alt} className="ml-2" />
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function CopyButton({ text, className = "" }: { text: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={`align-middle text-xs text-emerald-700 hover:underline dark:text-emerald-400 ${className}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* ignore */
        }
      }}
    >
      {done ? "Skopiowano" : "Kopiuj"}
    </button>
  );
}
