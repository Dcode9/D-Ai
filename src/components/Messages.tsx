import { memo, useEffect, useRef, useState, useMemo } from "react";
import type { Message, WorkData, WorkStep, SearchResult } from "../hooks/useChat";
import { Aura, type AuraState } from "./Aura";
import { ArtifactPreview } from "./ArtifactPreview";
import { cn } from "../utils/cn";
import { GenUI, parseGenSpec, wrapBareGenUI } from "./GenUI";
import { processMathAndMarkdown } from "../lib/renderMarkdown";

type Props = {
  messages: Message[];
  state: AuraState;
  onOpenStudio?: (code: string, title?: string) => void;
  onBranch?: (messageId: string) => void;
  onRegenerate?: (prompt: string) => void;
};

function formatDuration(sec: number): string {
  if (!sec || sec < 1) return "under a second";
  const rounded = Math.round(sec);
  return `${rounded} second${rounded === 1 ? "" : "s"}`;
}

function ChevronIcon({ open, className }: { open: boolean; className?: string }) {
  return (
    <svg
      className={cn(
        "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
        open ? "rotate-180" : "rotate-0",
        className,
      )}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

/** Individual Accordion for a Thought step */
function ThoughtStepItem({ step }: { step: WorkStep & { type: "thought" } }) {
  const [open, setOpen] = useState(false);
  const durationLabel = formatDuration(step.durationSec);

  if (!step.content || !step.content.trim()) return null;

  return (
    <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-default)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left font-sans text-[13px] font-medium text-cream/85 transition-colors hover:text-cream"
      >
        <div className="flex items-center gap-2">
          <svg
            className="h-3.5 w-3.5 shrink-0 text-gold"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z" />
            <path d="M9 21h6" />
          </svg>
          <span className="tabular-nums">Thought for {durationLabel}</span>
        </div>
        <ChevronIcon open={open} className="text-gold/65" />
      </button>

      {open && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-code)] px-3.5 py-3">
          <div className="scroll-gold overscroll-contain max-h-64 overflow-y-auto whitespace-pre-wrap font-mono text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
            {step.content}
          </div>
        </div>
      )}
    </div>
  );
}

/** Individual Accordion for a Search step */
function SearchStepItem({ step }: { step: WorkStep & { type: "search" } }) {
  const [open, setOpen] = useState(false);
  const count = step.websitesFound;

  return (
    <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-default)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left font-sans text-[13px] font-medium text-cream/85 transition-colors hover:text-cream"
      >
        <div className="flex items-center gap-2">
          <svg
            className="h-3.5 w-3.5 shrink-0 text-gold"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <span className="tabular-nums">
            Found {count} web {count === 1 ? "source" : "sources"}
          </span>
        </div>
        <ChevronIcon open={open} className="text-gold/65" />
      </button>

      {open && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] bg-[var(--bg-code)] px-3.5 py-3">
          {step.results.length > 0 ? (
            step.results.map((res: SearchResult, idx: number) => {
              let domain = "";
              try {
                domain = new URL(res.url).hostname.replace(/^www\./, "");
              } catch {
                domain = res.url;
              }

              return (
                <a
                  key={idx}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 transition-[border-color,background-color] hover:border-[var(--border-default)] hover:bg-[var(--bg-surface-elevated)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="line-clamp-1 font-sans text-[13.5px] font-medium text-cream transition-colors group-hover:text-gold-2">
                      {res.title || res.url}
                    </span>
                    <svg
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-gold-2"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                  </div>
                  {domain && (
                    <span className="mt-0.5 block truncate font-mono text-[11.5px] text-gold/80">
                      {domain}
                    </span>
                  )}
                  {res.snippet && (
                    <p className="mt-1 line-clamp-3 font-sans text-[12.5px] leading-relaxed text-[var(--text-muted)]">
                      {res.snippet}
                    </p>
                  )}
                </a>
              );
            })
          ) : (
            <p className="font-sans text-[12.5px] text-[var(--text-muted)]">
              Searched query: “{step.query}”
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Image generation progress card in D'Ai's warm obsidian and burnished brass palette. */
function LiveImageProgress({ hd }: { prompt?: string; hd?: boolean }) {
  const expect = hd ? 65 : 10;
  const [t, setT] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = window.setInterval(() => setT((Date.now() - t0) / 1000), 400);
    return () => window.clearInterval(id);
  }, []);
  const pct = Math.min(94, Math.round(100 * (1 - Math.exp((-2.2 * t) / expect))));
  const colors = ["#9c7b3e", "#c9a86a", "#7d5f2d", "#e8d3a0", "#b89149", "#6e5226"];
  const pos = [
    [-5, 5],
    [55, -10],
    [20, 45],
    [65, 50],
    [-10, 70],
    [40, 80],
  ];
  return (
    <div className="gen-card" style={{ aspectRatio: "1 / 1" }} role="status" aria-label="Generating image">
      <div className="absolute inset-0 bg-[var(--bg-code)]" />
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        {colors.map((c, i) => (
          <div
            key={i}
            className="gen-card__blob"
            style={{ left: `${pos[i][0]}%`, top: `${pos[i][1]}%`, animationDelay: `${-i * 1.1}s` }}
          >
            <div
              className="gen-card__core"
              style={{ background: `radial-gradient(circle, ${c} 0%, ${c} 28%, transparent 66%)` }}
            />
          </div>
        ))}
      </div>
      <svg className="pointer-events-none absolute inset-0 z-[2] h-full w-full" aria-hidden="true">
        <defs>
          <filter id="gcglow">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <rect
          className="gen-card__rect"
          x="0"
          y="0"
          width="100%"
          height="100%"
          rx="20"
          fill="none"
          stroke="#c9a86a"
          strokeWidth="12"
          pathLength="100"
          strokeDasharray="100 200"
          strokeDashoffset={100 - pct}
          strokeLinecap="round"
          filter="url(#gcglow)"
          style={{ strokeOpacity: 0.75 }}
        />
      </svg>
      <div className="gen-card__status tabular-nums">
        Generating image… {Math.floor(t)}s{hd ? " / ~60s" : ""}
      </div>
    </div>
  );
}

/** Individual Accordion for an Image Gen step */
function ImageStepItem({ step }: { step: WorkStep & { type: "image_gen" } }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-default)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left font-sans text-[13px] font-medium text-cream/85 transition-colors hover:text-cream"
      >
        <div className="flex items-center gap-2">
          <svg
            className="h-3.5 w-3.5 shrink-0 text-gold"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
          <span>Generated image</span>
        </div>
        <ChevronIcon open={open} className="text-gold/65" />
      </button>

      {open && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-code)] px-3.5 py-3">
          <p className="font-sans text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
            Prompt: “{step.prompt}”
          </p>
          {step.imageUrl && (
            <div className="mt-2 inline-block overflow-hidden rounded-[var(--radius-xs)]">
              <img
                src={step.imageUrl}
                alt="Generated image preview"
                className="dai-img-frame max-h-48 w-auto rounded-[var(--radius-xs)] object-contain"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function hostOf(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
}

/** Live activity: what D'Ai is doing right now. */
function LiveWork({ work }: { work: WorkData }) {
  const steps = work.steps;
  const live = [...steps].reverse().find((x) => x.isLive);
  const lastSearch = [...steps]
    .reverse()
    .find((x) => x.type === "search" && !x.isLive) as (WorkStep & { type: "search" }) | undefined;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 1300);
    return () => window.clearInterval(id);
  }, []);
  const chips = steps.filter((x) => !x.isLive && (x.type === "search" || x.type === "image_gen"));
  let label = "Thinking";
  let target = "";
  if (live?.type === "search") {
    label = "Searching the web";
    target = live.query;
  } else if (live?.type === "thought") {
    label = "Thinking";
    target = live.durationSec ? formatDuration(live.durationSec) : "";
  } else if (!live && lastSearch && lastSearch.results.length) {
    label = "Reading sources";
    target = hostOf(lastSearch.results[tick % lastSearch.results.length].url);
  }
  if (live?.type === "image_gen") {
    return (
      <div className="mb-3 space-y-2">
        {chips.map((c) => (
          <StepChip key={c.id} step={c} />
        ))}
        <LiveImageProgress prompt={live.prompt} hd={(live as any).hd} />
      </div>
    );
  }
  return (
    <div className="mb-3 space-y-2" role="status" aria-live="polite">
      {chips.map((c) => (
        <StepChip key={c.id} step={c} />
      ))}
      <div key={label} className="rise flex items-center gap-3">
        <Aura state="thinking" size={32} ring={false} />
        <div className="min-w-0">
          <div className="shimmer-text font-sans text-[14px] font-medium text-cream/90">
            {label}…
          </div>
          {target && (
            <div key={target} className="rise tabular-nums truncate font-mono text-[12px] text-[var(--text-muted)]">
              {target}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StepChip({ step }: { step: WorkStep }) {
  const count = step.type === "search" ? step.results?.length || 0 : 0;
  if (step.type !== "search" && step.type !== "image_gen") return null;
  return (
    <div className="rise flex items-center gap-2 font-sans text-[12.5px] text-[var(--text-muted)]">
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shrink-0 text-gold/80"
        aria-hidden="true"
      >
        <path d="M20 6L9 17l-5-5" />
      </svg>
      <span className="truncate">
        {step.type === "search" ? (
          <>
            Searched “{step.query}”
            {count > 0 && (
              <span className="tabular-nums ml-1.5 font-mono text-[11.5px] text-gold/75">
                ({count} {count === 1 ? "source" : "sources"})
              </span>
            )}
          </>
        ) : (
          "Image ready"
        )}
      </span>
    </div>
  );
}

/** Complete Work / Agentic Execution Accordion */
function WorkAccordion({ work }: { work?: WorkData }) {
  const [isMasterOpen, setIsMasterOpen] = useState(false);

  const visibleSteps = useMemo(() => {
    return (work?.steps || []).filter((s) => {
      if (s.type === "thought") return Boolean(s.content && s.content.trim());
      if (s.type === "search") return true;
      if (s.type === "image_gen") return true;
      return false;
    });
  }, [work?.steps]);

  if (!work) return null;
  if (!work.isWorking && visibleSteps.length === 0) return null;
  if (
    !work.isWorking &&
    !visibleSteps.some((x) => x.type === "search" || x.type === "image_gen") &&
    (work.totalDurationSec || 0) < 4
  ) {
    return null;
  }

  if (work.isWorking) return <LiveWork work={work} />;

  const totalLabel = formatDuration(work.totalDurationSec);
  const searchCount = visibleSteps.filter((x) => x.type === "search").length;

  return (
    <div className="mb-2.5">
      <button
        type="button"
        onClick={() => setIsMasterOpen((prev) => !prev)}
        className="dai-press inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-xs)] px-1.5 py-1 font-sans text-[12.5px] text-[var(--text-muted)] hover:bg-white/[.04] hover:text-cream"
        aria-expanded={isMasterOpen}
      >
        <span className="tabular-nums">
          Thought for {totalLabel}
          {searchCount > 0 ? `, ${searchCount} ${searchCount === 1 ? "search" : "searches"}` : ""}
        </span>
        <ChevronIcon open={isMasterOpen} className="h-3.5 w-3.5 opacity-70" />
      </button>

      {isMasterOpen && (
        <div className="step-rail ml-1 mt-2 space-y-2">
          {visibleSteps.map((step) => {
            if (step.type === "thought") {
              return (
                <div key={step.id} className="step-node">
                  <ThoughtStepItem step={step} />
                </div>
              );
            }
            if (step.type === "search") {
              return (
                <div key={step.id} className="step-node">
                  <SearchStepItem step={step} />
                </div>
              );
            }
            if (step.type === "image_gen") {
              return (
                <div key={step.id} className="step-node">
                  <ImageStepItem step={step} />
                </div>
              );
            }
            if (step.type === "memory") {
              return (
                <div key={step.id} className="flex items-center gap-2 py-1 font-sans text-[12.5px] text-gold/85">
                  <span>
                    {step.action === "add"
                      ? `Stored memory: “${step.fact}”`
                      : "Recalled personal memory context"}
                  </span>
                </div>
              );
            }
            return null;
          })}
        </div>
      )}
    </div>
  );
}

/** Custom CodeBlock component with language badge, copy action, and Open in Studio */
function CodeBlock({
  lang,
  code,
  onOpenStudio,
}: {
  lang: string;
  code: string;
  onOpenStudio?: (code: string, title?: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isWebCode = /^(html|htm|jsx?|tsx?|css|svg|vue|web)$/i.test(lang);

  return (
    <div className="group relative my-3.5 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-code)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-white/[.03] px-3.5 py-2">
        <span className="font-mono text-[12px] text-[var(--text-muted)]">
          {lang || "code"}
        </span>
        <div className="flex items-center gap-1.5">
          {isWebCode && onOpenStudio && (
            <button
              type="button"
              onClick={() => onOpenStudio(code, `${lang.toUpperCase()} Snippet`)}
              className="dai-press inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-gold/10 px-2.5 py-1 font-sans text-[12px] font-medium text-cream hover:border-[var(--border-strong)] hover:bg-gold/20"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              <span>Studio</span>
            </button>
          )}

          <button
            type="button"
            onClick={copy}
            className="dai-press inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-xs)] px-2.5 py-1 font-sans text-[12px] text-[var(--text-muted)] hover:bg-white/[.07] hover:text-cream"
            aria-label={copied ? "Code copied" : "Copy code"}
          >
            {copied ? (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                <span>Copied</span>
              </>
            ) : (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="scroll-gold overscroll-contain overflow-x-auto p-4 font-mono text-[13.5px] leading-[1.6] text-[#f0e6d2]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/** Split prose at blank lines into paragraphs, keeping lists, tables, quotes, indents and $$ math together. */
function splitProseBlocks(part: string): string[] {
  const raw = part.split(/\n{2,}/);
  const out: string[] = [];
  for (const r of raw) {
    if (!r.trim()) continue;
    const prev = out[out.length - 1];
    const sticky = /^\s*([-*+]\s|\d+[.)]\s|>|\||\s{2,}|\t)/.test(r);
    const prevOpen =
      prev !== undefined &&
      ((prev.match(/\$\$/g) || []).length % 2 === 1 ||
        /^\s*([-*+]\s|\d+[.)]\s|\|)/.test(prev.split("\n").pop() || ""));
    if (prev !== undefined && (sticky || prevOpen)) out[out.length - 1] = prev + "\n\n" + r;
    else out.push(r);
  }
  return out.length ? out : [part];
}

function isBalanced(t: string): boolean {
  const n = (re: RegExp) => (t.match(re) || []).length;
  if (n(/\*\*/g) % 2) return false;
  if (n(/__/g) % 2) return false;
  if (n(/`/g) % 2) return false;
  if (n(/\$/g) % 2) return false;
  if (n(/(?<!\*)\*(?!\*)/g) % 2) return false;
  if (n(/\[/g) !== n(/\]/g)) return false;
  if (/\]\([^)]*$/.test(t)) return false;
  return true;
}

function safeStreamPrefix(block: string): string {
  const cuts: number[] = [];
  const re = /([.!?:;][)"'”]*(?=\s)|\n)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(block))) cuts.push(m.index + m[0].length);
  if (/[.!?]$/.test(block.trimEnd())) cuts.push(block.length);
  for (let i = cuts.length - 1; i >= 0; i--) {
    const pre = block.slice(0, cuts[i]);
    if (isBalanced(pre)) return pre;
  }
  return "";
}

/** Segmented Markdown Renderer combining custom CodeBlock components, KaTeX math, GenUI, and Artifact Previews */
function RichMarkdown({
  text,
  streaming,
  imageUrl,
  onOpenStudio,
}: {
  text: string;
  streaming?: boolean;
  imageUrl?: string;
  onOpenStudio?: (code: string, title?: string) => void;
}) {
  const renderedContent = useMemo(() => {
    if (!text.trim()) return null;

    try {
      let processedText = wrapBareGenUI(text);
      const backtickCount = (processedText.match(/```/g) || []).length;
      if (backtickCount % 2 === 1) {
        processedText = processedText + "\n```";
      }

      const parts = processedText.split(/(```[\s\S]*?```)/g);
      return parts.map((part, idx) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const firstLineEnd = part.indexOf("\n");
          const rawLang = part.slice(3, firstLineEnd > 0 ? firstLineEnd : 3).trim().toLowerCase();
          const lang = rawLang.split(/\s+/)[0] || "";
          const code = firstLineEnd > 0 ? part.slice(firstLineEnd + 1, -3) : "";

          if (lang === "dai-ui") {
            const spec = parseGenSpec(code.trim());
            return spec ? (
              <GenUI key={`ui-${idx}`} spec={spec} />
            ) : (
              <div
                key={`ui-${idx}`}
                className="shimmer-text my-4 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 font-sans text-[14px] text-[var(--text-muted)]"
              >
                Composing…
              </div>
            );
          }

          const isExplicitArtifact = lang === "dai-artifact" || lang === "artifact";
          const hasMarkup =
            /<(!doctype|html|head|body|div|svg|button|main|header|section|style|script|form|canvas|table|p|span|nav|h[1-6]|input|ul|li|footer|article)[\s>]/i.test(
              code,
            );
          const isWebLang = /^(html?|svg|xml|jsx?|tsx?|vue|web)$/i.test(lang) || !lang;
          const isWebArtifact = (isWebLang && hasMarkup) || (lang.startsWith("html") && code.includes("<"));

          if (isExplicitArtifact || isWebArtifact) {
            return (
              <ArtifactPreview
                key={`artifact-${idx}`}
                code={code}
                lang={lang || "html"}
                title={isExplicitArtifact ? "Interactive Output" : "Web Prototype"}
                onOpenStudio={onOpenStudio}
              />
            );
          }

          return (
            <CodeBlock
              key={`code-${idx}`}
              lang={lang || "code"}
              code={code}
              onOpenStudio={onOpenStudio}
            />
          );
        }
        if (!part.trim()) return null;
        const blocks = splitProseBlocks(part);
        const lastPart = idx === parts.length - 1;
        return blocks.map((b, bi) => {
          let src = b;
          if (streaming && lastPart && bi === blocks.length - 1) {
            src = safeStreamPrefix(b);
            if (!src.trim()) return null;
          }
          return (
            <div
              key={`prose-${idx}-${bi}`}
              className={`dai-prose${streaming ? " dai-swipe" : ""}`}
              dangerouslySetInnerHTML={{ __html: processMathAndMarkdown(src) }}
            />
          );
        });
      });
    } catch {
      return <div className="dai-prose whitespace-pre-wrap">{text}</div>;
    }
  }, [text, onOpenStudio, streaming]);

  return (
    <div className="space-y-2.5">
      {renderedContent}

      {imageUrl && (
        <div className="my-3.5 inline-block overflow-hidden rounded-[var(--radius-md)] bg-[var(--bg-code)] p-1.5 border border-[var(--border-subtle)]">
          <img
            src={imageUrl}
            alt="Generated visual output from D'Ai"
            className="dai-img-frame max-h-[520px] w-auto rounded-[10px] object-contain"
            loading="lazy"
          />
        </div>
      )}
    </div>
  );
}

const IC = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function ActionBtn({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        try {
          navigator.vibrate?.(8);
        } catch {}
        onClick();
      }}
      title={label}
      aria-label={label}
      aria-pressed={active !== undefined ? active : undefined}
      className={cn(
        "dai-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-cream/50 hover:bg-white/[.07] hover:text-cream",
        active && "text-gold-2",
      )}
    >
      {children}
    </button>
  );
}

const CheckIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" {...IC}>
    <path d="M20 6L9 17l-5-5" />
  </svg>
);
const CopyIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" {...IC}>
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

function UserBubbleInner({
  m,
  onBranch,
}: {
  m: Message;
  onBranch?: (messageId: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const text = m.content.replace(/\[UPLOADED_IMAGE:[^\]]*\]\n?/g, "").trim();
  return (
    <div data-role="user" className="rise group flex flex-col items-end gap-1">
      <div className="max-w-[85%] rounded-[20px] rounded-br-[6px] border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-4 py-2.5 shadow-[0_2px_12px_rgba(0,0,0,0.22)] sm:max-w-[78%]">
        {m.mode && (
          <div className="mb-1 font-mono text-[11px] text-gold/80">{m.mode}</div>
        )}
        <p className="whitespace-pre-wrap break-words font-sans text-[15.5px] leading-[1.6] text-cream [text-wrap:pretty]">
          {text || m.content}
        </p>
      </div>
      <div className="flex items-center opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
        <ActionBtn
          label={copied ? "Copied message" : "Copy message"}
          onClick={() => {
            navigator.clipboard?.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? CheckIcon : CopyIcon}
        </ActionBtn>
        <ActionBtn
          label="Edit message"
          onClick={() => window.dispatchEvent(new CustomEvent("dai:edit", { detail: { text } }))}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" {...IC}>
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </ActionBtn>
        {onBranch && (
          <ActionBtn label="Branch from here" onClick={() => onBranch(m.id)}>
            <svg width="16" height="16" viewBox="0 0 24 24" {...IC}>
              <circle cx="6" cy="5" r="2" />
              <circle cx="6" cy="19" r="2" />
              <circle cx="18" cy="9" r="2" />
              <path d="M6 7v10" />
              <path d="M18 11c0 4-6 3-12 6" />
            </svg>
          </ActionBtn>
        )}
      </div>
    </div>
  );
}

function AssistantRowInner({
  m,
  isLatest,
  rowRef,
  onBranch,
  onOpenStudio,
  onRegenerate,
  prompt,
}: {
  m: Message;
  isLatest: boolean;
  rowRef: (el: HTMLDivElement | null) => void;
  onBranch?: (messageId: string) => void;
  onOpenStudio?: (code: string, title?: string) => void;
  onRegenerate?: (prompt: string) => void;
  prompt?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [fb, setFb] = useState<string>(() => {
    try {
      return localStorage.getItem(`dai-fb:${m.id}`) || "";
    } catch {
      return "";
    }
  });
  const rate = (v: string) => {
    const next = fb === v ? "" : v;
    setFb(next);
    try {
      next ? localStorage.setItem(`dai-fb:${m.id}`, next) : localStorage.removeItem(`dai-fb:${m.id}`);
    } catch {}
  };

  const copyAll = () => {
    navigator.clipboard?.writeText(m.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: m.content });
      else {
        await navigator.clipboard?.writeText(m.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {}
  };

  const isWorking = Boolean(m.work?.isWorking);
  const waiting = Boolean(m.streaming && !m.content.trim() && !m.imageUrl);
  const answerRef = useRef<HTMLDivElement | null>(null);

  return (
    <div ref={isLatest ? rowRef : undefined} className="rise min-w-0 font-sans">
      {waiting ? (
        <LiveWork
          work={
            m.work
              ? { ...m.work, isWorking: true }
              : { totalDurationSec: 0, steps: [], isWorking: true }
          }
        />
      ) : (
        m.work && <WorkAccordion work={m.work} />
      )}

      <div ref={answerRef}>
        <RichMarkdown
          text={m.content}
          streaming={m.streaming && !isWorking}
          imageUrl={m.imageUrl}
          onOpenStudio={onOpenStudio}
        />
      </div>

      {!m.streaming && m.content && (
        <div className="-ml-2 mt-1.5 flex flex-wrap items-center gap-0.5">
          <ActionBtn label={copied ? "Copied response" : "Copy response"} onClick={copyAll}>
            {copied ? CheckIcon : CopyIcon}
          </ActionBtn>
          <ActionBtn label="Good response" active={fb === "up"} onClick={() => rate("up")}>
            <svg width="16" height="16" viewBox="0 0 24 24" {...IC} fill={fb === "up" ? "currentColor" : "none"}>
              <path d="M7 10v11H3V10Z" />
              <path d="M7 10l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8a2 2 0 0 1-2 1.7H7" />
            </svg>
          </ActionBtn>
          <ActionBtn label="Bad response" active={fb === "down"} onClick={() => rate("down")}>
            <svg width="16" height="16" viewBox="0 0 24 24" {...IC} fill={fb === "down" ? "currentColor" : "none"}>
              <path d="M17 14V3h4v11Z" />
              <path d="M17 14l-4 8a3 3 0 0 1-3-3v-4H4.5a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 5.9 3H17" />
            </svg>
          </ActionBtn>
          {prompt && onRegenerate && (
            <ActionBtn label="Regenerate response" onClick={() => onRegenerate(prompt)}>
              <svg width="16" height="16" viewBox="0 0 24 24" {...IC}>
                <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
                <path d="M3 21v-5h5" />
                <path d="M3 12A9 9 0 0 1 18.5 5.8L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
            </ActionBtn>
          )}
          <ActionBtn label="Share response" onClick={share}>
            <svg width="16" height="16" viewBox="0 0 24 24" {...IC}>
              <path d="M12 3v12" />
              <path d="M7 8l5-5 5 5" />
              <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
            </svg>
          </ActionBtn>
          {onBranch && (
            <ActionBtn label="Branch conversation" onClick={() => onBranch(m.id)}>
              <svg width="16" height="16" viewBox="0 0 24 24" {...IC}>
                <circle cx="6" cy="5" r="2" />
                <circle cx="6" cy="19" r="2" />
                <circle cx="18" cy="9" r="2" />
                <path d="M6 7v10" />
                <path d="M18 11c0 4-6 3-12 6" />
              </svg>
            </ActionBtn>
          )}
        </div>
      )}
    </div>
  );
}

const UserBubble = memo(UserBubbleInner, (a, b) => a.m === b.m && a.onBranch === b.onBranch);
const AssistantRow = memo(
  AssistantRowInner,
  (a, b) =>
    a.m === b.m &&
    a.isLatest === b.isLatest &&
    a.onBranch === b.onBranch &&
    a.onOpenStudio === b.onOpenStudio &&
    a.prompt === b.prompt &&
    a.onRegenerate === b.onRegenerate,
);

export function Messages({ messages, onBranch, onOpenStudio, onRegenerate }: Props) {
  const latestRowRef = useRef<HTMLDivElement | null>(null);
  const scrolledAssistantIdRef = useRef<string | null>(null);

  useEffect(() => {
    const latestAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (latestAssistant && latestAssistant.id !== scrolledAssistantIdRef.current) {
      scrolledAssistantIdRef.current = latestAssistant.id;
      if (latestRowRef.current) {
        const users = latestRowRef.current.parentElement?.querySelectorAll('[data-role="user"]');
        const target = (users && users.length ? users[users.length - 1] : latestRowRef.current) as HTMLElement;
        target.scrollIntoView({ behavior: "smooth", block: "start", inline: "nearest" });
      }
    }
  }, [messages]);

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");

  return (
    <div className="mx-auto flex w-full max-w-[740px] flex-col gap-6 px-4 pb-8 pt-4 sm:px-5 md:gap-7">
      {messages.map((m, mi) =>
        m.role === "user" ? (
          <UserBubble key={m.id} m={m} onBranch={onBranch} />
        ) : (
          <AssistantRow
            key={m.id}
            m={m}
            isLatest={m.id === lastAssistant?.id}
            rowRef={(el) => {
              if (m.id === lastAssistant?.id) {
                latestRowRef.current = el;
              }
            }}
            onBranch={onBranch}
            onOpenStudio={onOpenStudio}
            onRegenerate={onRegenerate}
            prompt={[...messages.slice(0, mi)]
              .reverse()
              .find((x) => x.role === "user")
              ?.content.replace(/\[UPLOADED_IMAGE:[^\]]*\]\n?/g, "")
              .trim()}
          />
        ),
      )}
    </div>
  );
}
