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

/** Wikipedia /wiki/Title URL -> title, else null */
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
                title: String(p.title || "").replace(/^File:/, "").replace(/\.\w+$/, ""),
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
          "absolute inset-0 z-30 bg-[var(--bg-overlay)] backdrop-blur-[2px] transition-opacity duration-200",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Wikipedia reader"
        aria-hidden={!open}
        className={cn(
          "overscroll-contain absolute right-0 top-0 z-40 flex h-full w-[min(540px,96vw)] flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[-12px_0_44px_rgba(0,0,0,0.6)] transition-transform duration-300 ease-[var(--ease-out)]",
          open ? "translate-x-0" : "translate-x-full pointer-events-none",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2">
            {stack.length > 1 && (
              <button
                type="button"
                onClick={() => setStack((st) => st.slice(0, -1))}
                aria-label="Previous article"
                className="dai-press flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-cream/70 hover:bg-white/[.07] hover:text-cream"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
            )}
            <h2 className="truncate font-display text-[24px] leading-tight text-cream">Wikipedia</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Wikipedia reader"
            className="dai-press flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-cream/65 hover:bg-white/[.07] hover:text-cream"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <form
          className="px-5 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) {
              go(q.trim());
              setQ("");
            }
          }}
        >
          <label htmlFor="dai-wiki-search" className="sr-only">
            Search Wikipedia
          </label>
          <input
            id="dai-wiki-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Look up a topic on Wikipedia…"
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-sans text-[16px] text-cream focus:border-[var(--border-strong)] sm:text-[14px]"
          />
        </form>

        <div
          ref={scroller}
          className="scroll-gold overscroll-contain min-h-0 flex-1 overflow-y-auto px-5 pb-8"
        >
          {state === "loading" && !sum && (
            <p role="status" className="py-4 font-sans text-[14px] text-[var(--text-muted)]">
              Loading “{title}”…
            </p>
          )}
          {state === "missing" && (
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-white/[.02] p-4">
              <p className="font-sans text-[14.5px] font-medium text-cream">Article not found</p>
              <p className="mt-1 font-sans text-[13.5px] text-[var(--text-muted)]">
                No Wikipedia entry matched “{title}”. Try a broader term above.
              </p>
            </div>
          )}
          {sum && (
            <article className="max-w-[65ch]">
              <h3 className="font-display text-[32px] leading-[1.15] text-cream [text-wrap:balance]">
                {sum.title}
              </h3>
              {sum.description && (
                <p className="mt-1 font-sans text-[13.5px] text-gold/85">{sum.description}</p>
              )}
              {sum.thumb && (
                <img
                  src={sum.thumb}
                  alt={sum.title}
                  loading="lazy"
                  className="dai-img-frame mt-4 max-h-[260px] w-full rounded-[var(--radius-sm)] object-cover"
                />
              )}
              {sum.extract && (
                <p className="mt-4 font-sans text-[15px] leading-[1.65] text-cream/90 [text-wrap:pretty]">
                  {sum.extract}
                </p>
              )}
              {sections.map((s, i) => (
                <details
                  key={i}
                  className="group mt-3.5 border-t border-[var(--border-subtle)] pt-2.5"
                  open={!s.heading}
                >
                  {s.heading && (
                    <summary className="cursor-pointer list-none font-display text-[21px] text-cream/95 transition-colors hover:text-gold-2">
                      {s.heading}
                    </summary>
                  )}
                  <p className="mt-2 whitespace-pre-line font-sans text-[14.5px] leading-[1.65] text-[var(--text-secondary)]">
                    {s.body.length > 1800 ? s.body.slice(0, 1800) + "…" : s.body}
                  </p>
                </details>
              ))}
              {imgs.length > 0 && (
                <div className="mt-6">
                  <div className="flex items-baseline justify-between">
                    <h4 className="font-display text-[21px] text-cream">Images</h4>
                    <span className="font-sans text-[12px] text-[var(--text-muted)]">Wikimedia Commons</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {imgs.map((im, i) => (
                      <a
                        key={i}
                        href={im.full}
                        target="_blank"
                        rel="noreferrer"
                        className="group block overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-code)]"
                      >
                        <img
                          src={im.thumb}
                          alt={im.title}
                          loading="lazy"
                          className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span
                          className="block truncate px-2.5 py-1.5 font-sans text-[11.5px] text-[var(--text-muted)]"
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
                  <h4 className="font-display text-[21px] text-cream">Related articles</h4>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {related.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => go(t)}
                        className="dai-press cursor-pointer rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-white/[.03] px-2.5 py-1 font-sans text-[13px] text-cream/85 hover:border-[var(--border-default)] hover:text-cream"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {sum.url && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 font-sans text-[12.5px]">
                  <a
                    href={sum.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-gold-2 underline decoration-gold/40 underline-offset-2 transition-colors hover:text-cream"
                  >
                    <span>Read full article on Wikipedia</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                  </a>
                  <span className="text-[var(--text-muted)]">Text licensed CC BY-SA</span>
                </div>
              )}
            </article>
          )}
        </div>
      </aside>
    </>
  );
}
