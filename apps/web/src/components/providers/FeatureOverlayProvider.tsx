"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const SEEN_KEY = "demo-overlays-seen";

function getSeenIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function markSeen(id: string) {
  const seen = getSeenIds();
  seen.add(id);
  localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
}

interface OverlayContent {
  id: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
}

interface FeatureOverlayContextValue {
  show: (content: OverlayContent) => void;
}

const FeatureOverlayContext = createContext<FeatureOverlayContextValue>({
  show: () => {},
});

export function useFeatureOverlay() {
  return useContext(FeatureOverlayContext);
}

export function FeatureOverlayProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<OverlayContent | null>(null);
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setSeenIds(getSeenIds());
  }, []);

  const show = useCallback(
    (content: OverlayContent) => {
      if (seenIds.has(content.id)) return;
      setCurrent(content);
    },
    [seenIds],
  );

  function dismiss() {
    if (current) {
      markSeen(current.id);
      setSeenIds((prev) => new Set([...prev, current.id]));
    }
    setCurrent(null);
  }

  return (
    <FeatureOverlayContext.Provider value={{ show }}>
      {children}
      {current && (
        <FeatureOverlayDialog content={current} onDismiss={dismiss} />
      )}
    </FeatureOverlayContext.Provider>
  );
}

function FeatureOverlayDialog({
  content,
  onDismiss,
}: {
  content: {
    id: string;
    title: string;
    body: string;
    ctaLabel?: string;
    ctaHref?: string;
  };
  onDismiss: () => void;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: div preserves scroll-lock + backdrop; <dialog> lacks backdrop-blur support
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fov-title"
      aria-describedby="fov-body"
      className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={onDismiss}
      onKeyDown={(e) => e.key === "Escape" && onDismiss()}
    >
      <div
        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Overlay schließen"
          className="absolute top-4 right-4 rounded-full p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div className="mb-1">
          <span className="inline-block text-xs font-semibold text-blue-600 bg-blue-50 rounded-full px-2.5 py-0.5 mb-3">
            Funktion entdecken
          </span>
          <h2
            id="fov-title"
            className="text-base font-bold text-slate-900 leading-snug"
          >
            {content.title}
          </h2>
        </div>

        <p
          id="fov-body"
          className="text-sm text-slate-600 leading-relaxed mt-2"
        >
          {content.body}
        </p>

        <div className="mt-5 flex flex-col gap-2">
          {content.ctaHref && content.ctaLabel && (
            <a
              href={content.ctaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] flex items-center justify-center rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-600 active:bg-blue-800 transition-colors"
            >
              {content.ctaLabel}
            </a>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            Verstanden
          </button>
        </div>
      </div>
    </div>
  );
}
