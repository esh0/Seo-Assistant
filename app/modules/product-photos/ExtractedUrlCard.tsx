"use client";

import { useState } from "react";

type ThumbMode = "direct" | "proxy" | "placeholder";

function shortenUrl(u: string, max = 52) {
  try {
    const parsed = new URL(u);
    const path = parsed.pathname + parsed.search;
    const host = parsed.hostname;
    const combined = host + path;
    if (combined.length <= max) return combined;
    return combined.slice(0, Math.max(0, max - 1)) + "…";
  } catch {
    return u.length > max ? u.slice(0, max - 1) + "…" : u;
  }
}

export function ExtractedUrlCard({
  url,
  selected,
  onToggle,
  onRemove,
}: {
  url: string;
  selected: boolean;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  const [mode, setMode] = useState<ThumbMode>("direct");

  const src =
    mode === "direct"
      ? url
      : mode === "proxy"
        ? `/api/product-photos/preview?url=${encodeURIComponent(url)}`
        : null;

  return (
    <div className="relative">
      {onRemove ? (
        <button
          type="button"
          className="absolute right-1 top-1 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-300 bg-white/95 text-sm font-medium text-zinc-700 shadow-sm hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-900/95 dark:text-zinc-200 dark:hover:bg-zinc-800"
          aria-label="Usuń z wyboru"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
        >
          ×
        </button>
      ) : null}
      <div
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
        className={`flex cursor-pointer flex-col overflow-hidden rounded-lg border bg-zinc-50 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-zinc-900/40 ${
          selected
            ? "border-emerald-500 ring-2 ring-emerald-500/35"
            : "border-zinc-200 opacity-90 dark:border-zinc-700"
        }`}
        title={url}
      >
        <div className="relative aspect-square w-full bg-zinc-200 dark:bg-zinc-800">
          <span
            className="pointer-events-none absolute left-2 top-2 z-10 flex h-4 w-4 items-center justify-center rounded border border-zinc-500 bg-white shadow dark:border-zinc-400 dark:bg-zinc-950"
            aria-hidden
          >
            {selected ? (
              <span className="block h-2.5 w-2.5 rounded-sm bg-emerald-600" />
            ) : null}
          </span>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element -- zewnętrzne URL / własny endpoint podglądu
            <img
              key={mode}
              src={src}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
              onError={() => {
                setMode((m) => (m === "direct" ? "proxy" : "placeholder"));
              }}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-2 text-center text-xs leading-snug text-zinc-600 dark:text-zinc-400">
              Brak podglądu
              <span className="sr-only"> — {url}</span>
            </div>
          )}
        </div>
        <div className="border-t border-zinc-200 p-2 dark:border-zinc-700">
          <p className="line-clamp-3 break-all font-mono text-[10px] leading-tight text-zinc-600 dark:text-zinc-400">
            {shortenUrl(url)}
          </p>
        </div>
      </div>
    </div>
  );
}
