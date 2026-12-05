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
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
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
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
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
          "fixed inset-0 z-30 bg-[var(--bg-scrim)] transition-opacity duration-200",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="D’Verse Apps"
        aria-hidden={!open}
        className={cn(
          "fixed right-0 top-0 z-40 flex h-full flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[var(--shadow-overlay)] transition-transform duration-200 ease-[var(--ease-out)]",
          active ? "w-[min(920px,96vw)]" : "w-[min(400px,92vw)]",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2">
            {active && (
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Back to apps"
                className="btn-press flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
            )}
            <h2 className="font-display text-[18px] font-semibold text-[var(--text-primary)]">
              {active ? active.name : "D’Verse apps"}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {active && (
              <a
                href={src}
                target="_blank"
                rel="noreferrer"
                className="btn-press flex min-h-[40px] items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                Open in tab
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close apps"
              className="btn-press flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>

        {!active ? (
          <div className="dai-scroll flex-1 space-y-2.5 overflow-y-auto p-4">
            <p className="pb-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              Launch D’Verse apps directly inside your workspace.
            </p>
            {APPS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => launch(a)}
                className="btn-press flex w-full cursor-pointer items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-3.5 text-left hover:border-[var(--border-default)]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-hover)]">
                  {a.glyph}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="text-[15px] font-semibold text-[var(--text-primary)]">
                      {a.name}
                    </span>
                    <span className="text-[12px] text-[var(--text-muted)]">{a.tag}</span>
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {a.blurb}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="relative m-4 flex-1 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]">
            {!loaded && (
              <div className="absolute inset-0 flex items-center justify-center p-6">
                <div className="h-full w-full rounded-lg dai-skeleton" />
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
                    if (sess && win)
                      win.postMessage(
                        {
                          type: "dverse-auth:handoff",
                          access_token: sess.access_token,
                          refresh_token: sess.refresh_token,
                        },
                        origin,
                      );
                  });
                } catch {}
              }}
            />
          </div>
        )}
      </aside>
    </>
  );
}
