import { useEffect, useRef, useState } from "react";
import { cn } from "../utils/cn";

type Summary = { title: string; description?: string; extract?: string; thumb?: string; url?: string };
type Section = { heading: string; body: string };
type Img = { thumb: string; full: string; title: string; credit: string };

const WIKI = "https://en.wikipedia.org";
const cache = new Map<string, unknown>();

async function getJSON<T>(url: string): Promise<T | null> {
  if (cache.has(url)) return cache.get(url) as T;
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const j = (await r.json()) as T;
    cache.set(url, j);
    return j;
  } catch {
    return null;
  }
}

export function openWiki(title: string) {
  window.dispatchEvent(new CustomEvent("dai:open-wiki", { detail: { title } }));
}

export function wikiTitleFromHref(href: string): string | null {
  try {
    const u = new URL(href, window.location.href);
    if (!/(^|\.)wikipedia\.org$/.test(u.hostname) || !u.pathname.startsWith("/wiki/")) return null;
    return decodeURIComponent(u.pathname.slice(6)).replace(/_/g, " ");
  } catch {
    return null;
  }
}

function parseSections(text: string): Section[] {
  const out: Section[] = [];
  const skip = /^(see also|references|external links|further reading|notes|bibliography|sources|citations)$/i;
  let cur: Section = { heading: "", body: "" };
  for (const line of text.split("\n")) {
    const m = line.match(/^(={2,4})\s*(.+?)\s*\1\s*$/);
    if (m) {
      if (cur.body.trim()) out.push(cur);
      cur = { heading: m[2], body: "" };
    } else cur.body += line + "\n";
  }
  if (cur.body.trim()) out.push(cur);
  return out
    .filter((s) => !skip.test(s.heading))
    .map((s) => ({ ...s, body: s.body.trim() }))
    .slice(0, 8);
}

function stripHtml(s: string): string {
  return s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
}

type Props = { open: boolean; onClose: () => void; request: { title: string; n: number } | null };

export function WikiDrawer({ open, onClose, request }: Props) {
  const [stack, setStack] = useState<string[]>([]);
  const [sum, setSum] = useState<Summary | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [related, setRelated] = useState<string[]>([]);
  const [imgs, setImgs] = useState<Img[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "missing">("idle");
  const [q, setQ] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const title = stack[stack.length - 1];

  useEffect(() => {
    if (request?.title) setStack([request.title]);
  }, [request?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!title) return;
    let dead = false;
    setState("loading");
    setSum(null);
    setSections([]);
    setRelated([]);
    setImgs([]);
    scroller.current?.scrollTo({ top: 0 });
    const enc = encodeURIComponent(title.replace(/ /g, "_"));
    (async () => {
      const s = await getJSON<any>(`${WIKI}/api/rest_v1/page/summary/${enc}?redirect=true`);
      if (dead) return;
      if (!s || s.type === "https://mediawiki.org/wiki/HyperSwitch/errors/not_found" || !s.title) {
        const f = await getJSON<any>(
          `${WIKI}/w/api.php?action=opensearch&search=${encodeURIComponent(title)}&limit=1&format=json&origin=*`,
        );
        const alt = f?.[1]?.[0];
        if (alt && alt !== title) {
          setStack((st) => [...st.slice(0, -1), alt]);
          return;
        }
        setState("missing");
        return;
      }
      setSum({
        title: s.title,
        description: s.description,
        extract: s.extract,
        thumb: s.thumbnail?.source,
        url: s.content_urls?.desktop?.page,
      });
      setState("idle");
      const canon = s.title as string;
      const [full, links, commons] = await Promise.all([
        getJSON<any>(
          `${WIKI}/w/api.php?action=query&prop=extracts&explaintext=1&exlimit=1&titles=${encodeURIComponent(canon)}&format=json&origin=*&redirects=1`,
        ),
        getJSON<any>(
          `${WIKI}/w/api.php?action=query&prop=links&pllimit=60&plnamespace=0&titles=${encodeURIComponent(canon)}&format=json&origin=*&redirects=1`,
        ),
        getJSON<any>(
          `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(canon + " filetype:bitmap")}&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=420&format=json&origin=*`,
        ),
      ]);
      if (dead) return;
      const page: any = full?.query?.pages && Object.values(full.query.pages)[0];
      if (page?.extract) {
        const secs = parseSections(page.extract as string);
        setSections(
          secs[0] && !secs[0].heading && secs[0].body.length < (s.extract || "").length * 1.3
            ? secs.slice(1)
            : secs,
        );
      }
      const lp: any = links?.query?.pages && Object.values(links.query.pages)[0];
      const rel = ((lp?.links as { title: string }[]) || [])
        .map((l) => l.title)
        .filter((t) => t.length < 40 && !/^(List of|Index of)/.test(t));
      setRelated(rel.slice(0, 14));
      const ims: Img[] = Object.values(commons?.query?.pages || {})
        .map((p: any) => {
          const ii = p.imageinfo?.[0];
          const md = ii?.extmetadata || {};
          return ii?.thumburl && /\.(jpe?g|png|webp)(\?|$)/i.test(ii.url)
            ? {
                thumb: ii.thumburl as string,
                full: (ii.descriptionurl || ii.url) as string,
                title: String(p.title || "")
                  .replace(/^File:/, "")
                  .replace(/\.\w+$/, ""),
                credit: [stripHtml(md.Artist?.value || ""), md.LicenseShortName?.value]
                  .filter(Boolean)
                  .join(" — "),
              }
            : null;
        })
        .filter(Boolean) as Img[];
      setImgs(ims.slice(0, 8));
    })();
    return () => {
      dead = true;
    };
  }, [title]);

  const go = (t: string) => setStack((st) => [...st, t]);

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
        aria-label="Wikipedia reference"
        aria-hidden={!open}
        className={cn(
          "fixed right-0 top-0 z-40 flex h-full w-[min(540px,96vw)] flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[var(--shadow-overlay)] transition-transform duration-200 ease-[var(--ease-out)]",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {stack.length > 1 && (
              <button
                type="button"
                onClick={() => setStack((st) => st.slice(0, -1))}
                aria-label="Previous article"
                className="btn-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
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
            <h2 className="truncate font-display text-[17px] font-semibold text-[var(--text-primary)]">
              Reference
            </h2>
            <span className="text-[12.5px] text-[var(--text-muted)]">Wikipedia</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reference"
            className="btn-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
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

        <form
          className="px-4 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) {
              go(q.trim());
              setQ("");
            }
          }}
        >
          <label htmlFor="dai-wiki-search" className="sr-only">
            Look up a Wikipedia article
          </label>
          <input
            id="dai-wiki-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Look up a topic…"
            className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-3.5 text-[16px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] sm:text-[14px]"
          />
        </form>

        <div ref={scroller} className="dai-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-8">
          {state === "loading" && !sum && (
            <div className="space-y-3 pt-2" role="status" aria-label="Loading article">
              <div className="h-7 w-2/3 dai-skeleton" />
              <div className="h-4 w-1/2 dai-skeleton" />
              <div className="h-40 w-full dai-skeleton" />
              <div className="h-4 w-full dai-skeleton" />
              <div className="h-4 w-5/6 dai-skeleton" />
            </div>
          )}
          {state === "missing" && (
            <p className="text-[14px] text-[var(--text-secondary)]">
              No Wikipedia page found for “{title}”.
            </p>
          )}
          {sum && (
            <article>
              <h3 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
                {sum.title}
              </h3>
              {sum.description && (
                <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">{sum.description}</p>
              )}
              {sum.thumb && (
                <img
                  src={sum.thumb}
                  alt={sum.title}
                  loading="lazy"
                  className="dai-img-frame mt-4 max-h-[260px] w-full rounded-xl object-cover"
                />
              )}
              {sum.extract && (
                <p className="mt-4 text-[15px] leading-[1.65] text-[var(--text-primary)]">
                  {sum.extract}
                </p>
              )}
              {sections.map((s, i) => (
                <details
                  key={i}
                  className="mt-4 border-t border-[var(--border-subtle)] pt-3"
                  open={!s.heading}
                >
                  {s.heading && (
                    <summary className="min-h-[36px] cursor-pointer list-none text-[16px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent-hover)]">
                      {s.heading}
                    </summary>
                  )}
                  <p className="mt-2 whitespace-pre-line text-[14.5px] leading-[1.65] text-[var(--text-secondary)]">
                    {s.body.length > 1800 ? s.body.slice(0, 1800) + "…" : s.body}
                  </p>
                </details>
              ))}
              {imgs.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-[15px] font-semibold text-[var(--text-primary)]">
                    Images from Wikimedia Commons
                  </h4>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {imgs.map((im, i) => (
                      <a
                        key={i}
                        href={im.full}
                        target="_blank"
                        rel="noreferrer"
                        className="group block overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]"
                      >
                        <img
                          src={im.thumb}
                          alt={im.title}
                          loading="lazy"
                          className="h-32 w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                        <span
                          className="block truncate px-2.5 py-1.5 text-[11.5px] text-[var(--text-muted)]"
                          title={im.credit}
                        >
                          {im.credit || im.title}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
              {related.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-[15px] font-semibold text-[var(--text-primary)]">Related</h4>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {related.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => go(t)}
                        className="btn-press min-h-[36px] cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-3 py-1.5 text-[13px] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-hover)]"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {sum.url && (
                <a
                  href={sum.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex min-h-[44px] items-center text-[13px] font-medium text-[var(--accent-hover)] underline underline-offset-3 hover:text-[var(--text-primary)]"
                >
                  Read full article on Wikipedia (CC BY-SA)
                </a>
              )}
            </article>
          )}
        </div>
      </aside>
    </>
  );
}
