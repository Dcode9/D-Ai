import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../utils/cn";
import { getSession } from "../lib/supabase";

export type AppId = "tunes" | "quest";

type AppDef = { id: AppId; name: string; tag: string; blurb: string; url: string; glyph: ReactNode };

const APPS: AppDef[] = [
  {
    id: "tunes",
    name: "D’Tunes",
    tag: "Music",
    blurb: "Search and play songs, build queues and playlists.",
    url: "https://tunes.d-verse.in/",
    glyph: (
      <svg viewBox="0 0 48 48" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M19 33V13l18-4v20" />
        <circle cx="14" cy="34" r="5" />
        <circle cx="32" cy="30" r="5" />
      </svg>
    ),
  },
  {
    id: "quest",
    name: "D’Quest",
    tag: "Quizzes",
    blurb: "Play or generate quizzes, host live rooms with a PIN.",
    url: "https://d-quest.vercel.app/",
    glyph: (
      <svg viewBox="0 0 48 48" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M24 6l5 11 12 1.5-9 8 2.6 12L24 32.5 13.4 38.5 16 26.5l-9-8L19 17z" />
      </svg>
    ),
  },
];

export function openAppEvent(app: AppId, query?: string, play?: boolean) {
  window.dispatchEvent(new CustomEvent("dai:open-app", { detail: { app, query, play } }));
}

type Props = {
  open: boolean;
  onClose: () => void;
  initialApp?: { app: AppId; query?: string; play?: boolean; n: number } | null;
};

export function AppsDrawer({ open, onClose, initialApp }: Props) {
  const [active, setActive] = useState<AppDef | null>(null);
  const [src, setSrc] = useState("");
  const [loaded, setLoaded] = useState(false);

  const launch = (app: AppDef, query?: string, play?: boolean) => {
    setLoaded(false);
    setActive(app);
    setSrc(
      query
        ? `${app.url}?q=${encodeURIComponent(query)}${play && app.id === "tunes" ? "&play=1" : ""}`
        : app.url,
    );
  };

  useEffect(() => {
    if (!initialApp) return;
    const def = APPS.find((a) => a.id === initialApp.app);
    if (def) launch(def, initialApp.query, initialApp.play);
  }, [initialApp?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div
        className={cn(
          "absolute inset-0 z-30 bg-[var(--bg-overlay)] backdrop-blur-[2px] transition-opacity duration-200",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={active ? active.name : "Apps"}
        aria-hidden={!open}
        className={cn(
          "overscroll-contain absolute right-0 top-0 z-40 flex h-full flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[-12px_0_44px_rgba(0,0,0,0.6)] transition-[transform,width] duration-300 ease-[var(--ease-out)]",
          active ? "w-[min(920px,98vw)]" : "w-[min(400px,92vw)]",
          open ? "translate-x-0" : "translate-x-full pointer-events-none",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            {active && (
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Back to apps"
                className="dai-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-cream/70 hover:bg-white/[.07] hover:text-cream"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
            )}
            <h2 className="font-display text-[26px] leading-tight text-cream">
              {active ? active.name : "Apps"}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {active && (
              <a
                href={src}
                target="_blank"
                rel="noreferrer"
                className="dai-press inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] px-2.5 font-sans text-[12.5px] text-gold-2 hover:border-[var(--border-default)] hover:text-cream"
              >
                <span>Open tab</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close apps"
              className="dai-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-cream/65 hover:bg-white/[.07] hover:text-cream"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>

        {!active ? (
          <div className="scroll-gold overscroll-contain min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
            <p className="font-sans text-[14px] leading-relaxed text-[var(--text-muted)]">
              Your D’Verse apps, ready inside the workspace. Ask D’Ai to play a song or start a quiz and it opens here.
            </p>
            {APPS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => launch(a)}
                className="dai-press group flex w-full cursor-pointer items-center gap-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-code)] p-4 text-left hover:border-[var(--border-default)] hover:bg-white/[.04]"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-gold/12 text-gold-2">
                  {a.glyph}
                </span>
                <span className="min-w-0">
                  <span className="flex items-baseline gap-2">
                    <span className="font-display text-[22px] text-cream">{a.name}</span>
                    <span className="font-sans text-[12px] text-gold/80">{a.tag}</span>
                  </span>
                  <span className="mt-0.5 block font-sans text-[13.5px] leading-relaxed text-[var(--text-muted)]">
                    {a.blurb}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="relative mx-4 my-4 flex-1 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-code)]">
            {!loaded && (
              <div role="status" className="absolute inset-0 flex items-center justify-center font-sans text-[14px] text-[var(--text-muted)]">
                Opening {active.name}…
              </div>
            )}
            <iframe
              key={src}
              src={src}
              title={active.name}
              className="h-full w-full border-0"
              allow="autoplay; clipboard-write; fullscreen; microphone"
              onLoad={(e) => {
                setLoaded(true);
                try {
                  const origin = new URL(src, window.location.href).origin;
                  if (origin === window.location.origin) return;
                  const win = e.currentTarget.contentWindow;
                  void getSession().then((sess) => {
                    if (sess && win) {
                      win.postMessage(
                        {
                          type: "dverse-auth:handoff",
                          access_token: sess.access_token,
                          refresh_token: sess.refresh_token,
                        },
                        origin,
                      );
                    }
                  });
                } catch {
                  /* ignore */
                }
              }}
            />
          </div>
        )}
      </aside>
    </>
  );
}
