"use client";

export function LocalFileCard({
  previewUrl,
  fileName,
  selected,
  onToggle,
  onRemove,
}: {
  previewUrl: string;
  fileName: string;
  selected: boolean;
  onToggle: () => void;
  onRemove?: () => void;
}) {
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
        title={fileName}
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
          {/* eslint-disable-next-line @next/next/no-img-element -- podgląd z createObjectURL */}
          <img
            src={previewUrl}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="border-t border-zinc-200 p-2 dark:border-zinc-700">
          <p className="line-clamp-3 break-all font-mono text-[10px] leading-tight text-zinc-600 dark:text-zinc-400">
            {fileName}
          </p>
        </div>
      </div>
    </div>
  );
}
