import { memo, useEffect, useRef, useState, useMemo, type ReactNode } from "react";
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

const IC = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function formatDuration(sec: number): string {
  if (!sec || sec < 1) return "a moment";
  const rounded = Math.round(sec);
  return `${rounded}s`;
}

function ChevronIcon({ open, className }: { open: boolean; className?: string }) {
  return (
    <svg
      className={cn(
        "h-3.5 w-3.5 shrink-0 transition-transform duration-150",
        open ? "rotate-180" : "rotate-0",
        className,
      )}
      viewBox="0 0 24 24"
      {...IC}
      strokeWidth={2}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function ThoughtStepItem({ step }: { step: WorkStep & { type: "thought" } }) {
  const [open, setOpen] = useState(false);
  const durationLabel = formatDuration(step.durationSec);

  if (!step.content || !step.content.trim()) return null;

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="btn-press flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left text-[13.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <span className="flex items-center gap-2">
          <svg className="h-4 w-4 shrink-0 text-[var(--accent)]" viewBox="0 0 24 24" {...IC}>
            <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z" />
            <path d="M9 21h6" />
          </svg>
          <span>Reasoning ({durationLabel})</span>
        </span>
        <ChevronIcon open={open} className="text-[var(--text-muted)]" />
      </button>

      {open && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-code)] px-3.5 py-3">
          <div className="dai-scroll max-h-64 overflow-y-auto whitespace-pre-wrap font-mono text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
            {step.content}
          </div>
        </div>
      )}
    </div>
  );
}

function SearchStepItem({ step }: { step: WorkStep & { type: "search" } }) {
  const [open, setOpen] = useState(false);
  const count = step.websitesFound;

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="btn-press flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left text-[13.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <span className="flex items-center gap-2">
          <svg className="h-4 w-4 shrink-0 text-[var(--status-info)]" viewBox="0 0 24 24" {...IC}>
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <span>
            Web search ({count} source{count === 1 ? "" : "s"})
          </span>
        </span>
        <ChevronIcon open={open} className="text-[var(--text-muted)]" />
      </button>

      {open && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] p-3">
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
                  className="btn-press group block rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-3 hover:border-[var(--border-default)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="line-clamp-1 text-[13.5px] font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-hover)]">
                      {res.title || res.url}
                    </span>
                    <svg
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent-hover)]"
                      viewBox="0 0 24 24"
                      {...IC}
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                  </div>
                  {domain && (
                    <span className="mt-0.5 block truncate font-mono text-[12px] text-[var(--status-info)]">
                      {domain}
                    </span>
                  )}
                  {res.snippet && (
                    <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                      {res.snippet}
                    </p>
                  )}
                </a>
              );
            })
          ) : (
            <p className="px-1 text-[13px] text-[var(--text-secondary)]">
              Searched query: “{step.query}”
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Skeletal image generation frame with calibrated progress bar (no neon/purple blobs). */
function LiveImageProgress({ prompt, hd }: { prompt?: string; hd?: boolean }) {
  const expect = hd ? 65 : 10;
  const [t, setT] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = window.setInterval(() => setT((Date.now() - t0) / 1000), 400);
    return () => window.clearInterval(id);
  }, []);
  const pct = Math.min(94, Math.round(100 * (1 - Math.exp((-2.2 * t) / expect))));

  return (
    <div
      className="flex w-full max-w-[400px] flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5"
      style={{ aspectRatio: "1 / 1" }}
      role="status"
      aria-label="Generating image"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[13.5px] font-medium text-[var(--text-primary)]">
          <Aura state="thinking" size={20} />
          <span>Generating image</span>
        </span>
        <span className="tabular-nums font-mono text-[12px] text-[var(--text-muted)]">
          {Math.floor(t)}s{hd ? " / ~60s" : ""}
        </span>
      </div>

      <div className="my-6 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-4">
        <div className="h-full w-full rounded-lg dai-skeleton" />
      </div>

      <div className="space-y-2">
        {prompt && (
          <p className="line-clamp-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
            {prompt}
          </p>
        )}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-3)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-[transform] duration-300 ease-out"
            style={{ width: "100%", transformOrigin: "left", transform: `scaleX(${pct / 100})` }}
          />
        </div>
      </div>
    </div>
  );
}

function ImageStepItem({ step }: { step: WorkStep & { type: "image_gen" } }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="btn-press flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left text-[13.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <span className="flex items-center gap-2">
          <svg className="h-4 w-4 shrink-0 text-[var(--accent)]" viewBox="0 0 24 24" {...IC}>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
          <span>Image prompt</span>
        </span>
        <ChevronIcon open={open} className="text-[var(--text-muted)]" />
      </button>

      {open && (
        <div className="border-t border-[var(--border-subtle)] p-3.5">
          <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
            “{step.prompt}”
          </p>
          {step.imageUrl && (
            <div className="mt-3 overflow-hidden rounded-lg">
              <img
                src={step.imageUrl}
                alt="Generated image thumbnail"
                className="dai-img-frame max-h-48 w-auto rounded-lg object-contain"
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

function LiveWork({ work }: { work: WorkData }) {
  const steps = work.steps;
  const live = [...steps].reverse().find((x) => x.isLive);
  const lastSearch = [...steps]
    .reverse()
    .find((x) => x.type === "search" && !x.isLive) as
    | (WorkStep & { type: "search" })
    | undefined;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 1300);
    return () => window.clearInterval(id);
  }, []);

  const chips = steps.filter(
    (x) => !x.isLive && (x.type === "search" || x.type === "image_gen"),
  );
  let label = "Thinking";
  let target = "";
  if (live?.type === "search") {
    label = "Searching the web";
    target = live.query;
  } else if (live?.type === "thought") {
    label = "Reasoning";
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
    <div className="mb-4 space-y-3" role="status" aria-live="polite">
      {chips.map((c) => (
        <StepChip key={c.id} step={c} />
      ))}
      <div className="dai-enter flex items-center gap-2.5">
        <Aura state="thinking" size={24} />
        <div className="min-w-0">
          <div className="text-[14px] font-medium text-[var(--text-primary)]">{label}…</div>
          {target && (
            <div className="truncate font-mono text-[12px] text-[var(--text-muted)]">
              {target}
            </div>
          )}
        </div>
      </div>
      <div className="space-y-2 pt-1" aria-hidden="true">
        <div className="h-3.5 w-3/4 dai-skeleton" />
        <div className="h-3.5 w-11/12 dai-skeleton" />
        <div className="h-3.5 w-2/3 dai-skeleton" />
      </div>
    </div>
  );
}

function StepChip({ step }: { step: WorkStep }) {
  const text =
    step.type === "search"
      ? `Searched “${step.query}” (${step.results?.length || 0} sources)`
      : step.type === "image_gen"
        ? "Image generated"
        : "";
  if (!text) return null;
  return (
    <div className="dai-enter flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        {...IC}
        strokeWidth={2.2}
        className="shrink-0 text-[var(--status-success)]"
      >
        <path d="M20 6L9 17l-5-5" />
      </svg>
      <span className="truncate">{text}</span>
    </div>
  );
}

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
    <div className="mb-3">
      <button
        type="button"
        onClick={() => setIsMasterOpen((prev) => !prev)}
        className="btn-press inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
        aria-expanded={isMasterOpen}
      >
        <span>
          Thought for {totalLabel}
          {searchCount > 0 ? ` (${searchCount} ${searchCount === 1 ? "search" : "searches"})` : ""}
        </span>
        <ChevronIcon open={isMasterOpen} className="text-[var(--text-muted)]" />
      </button>

      {isMasterOpen && (
        <div className="step-rail mt-2 ml-1 space-y-2">
          {visibleSteps.map((step) => {
            if (step.type === "thought") {
              return <ThoughtStepItem key={step.id} step={step} />;
            }
            if (step.type === "search") {
              return <SearchStepItem key={step.id} step={step} />;
            }
            if (step.type === "image_gen") {
              return <ImageStepItem key={step.id} step={step} />;
            }
            if (step.type === "memory") {
              return (
                <div
                  key={step.id}
                  className="flex items-center gap-2 py-1 text-[13px] text-[var(--text-secondary)]"
                >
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
    <div className="my-4 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-code)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5">
        <span className="font-mono text-[12.5px] text-[var(--text-secondary)]">
          {lang || "code"}
        </span>
        <div className="flex items-center gap-1">
          {isWebCode && onOpenStudio && (
            <button
              type="button"
              onClick={() => onOpenStudio(code, `${lang || "Web"} snippet`)}
              className="btn-press flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-2.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-hover)]"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" {...IC}>
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
              <span>Studio</span>
            </button>
          )}

          <button
            type="button"
            onClick={copy}
            className="btn-press flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
            aria-label={copied ? "Code copied" : "Copy code"}
          >
            {copied ? (
              <>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  {...IC}
                  strokeWidth={2.2}
                  className="text-[var(--status-success)]"
                >
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                <span className="text-[var(--status-success)]">Copied</span>
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" {...IC}>
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="dai-scroll overflow-x-auto p-4 font-mono text-[13.5px] leading-[1.6] text-[var(--text-primary)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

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
                className="my-4 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
              >
                <div className="h-4 w-1/3 dai-skeleton" />
                <div className="h-16 w-full dai-skeleton" />
              </div>
            );
          }

          const isExplicitArtifact = lang === "dai-artifact" || lang === "artifact";
          const hasMarkup =
            /<(!doctype|html|head|body|div|svg|button|main|header|section|style|script|form|canvas|table|p|span|nav|h[1-6]|input|ul|li|footer|article)[\s>]/i.test(
              code,
            );
          const isWebLang = /^(html?|svg|xml|jsx?|tsx?|vue|web)$/i.test(lang) || !lang;
          const isWebArtifact =
            (isWebLang && hasMarkup) || (lang.startsWith("html") && code.includes("<"));

          if (isExplicitArtifact || isWebArtifact) {
            return (
              <ArtifactPreview
                key={`artifact-${idx}`}
                code={code}
                lang={lang || "html"}
                title={isExplicitArtifact ? "Interactive output" : "Web prototype"}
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
              className={cn("dai-prose", streaming && "dai-enter")}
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
    <div className="min-w-0 space-y-2.5">
      {renderedContent}

      {imageUrl && (
        <div className="my-4 inline-block overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-2">
          <img
            src={imageUrl}
            alt="Generated visual output"
            className="dai-img-frame max-h-[520px] w-auto rounded-xl object-contain"
            loading="lazy"
          />
        </div>
      )}
    </div>
  );
}

function ActionBtn({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: ReactNode;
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
      aria-pressed={active || undefined}
      className={cn(
        "btn-press flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]",
        active && "bg-[var(--accent-soft)] text-[var(--accent-hover)]",
      )}
    >
      {children}
    </button>
  );
}

const CheckIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" {...IC} strokeWidth={2.2}>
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
    <div data-role="user" className="dai-enter group flex flex-col items-end gap-1">
      <div className="max-w-[88%] rounded-2xl rounded-br-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-4 py-3 sm:max-w-[80%]">
        {m.mode && (
          <div className="mb-1 font-mono text-[11.5px] text-[var(--accent-hover)]">{m.mode}</div>
        )}
        <p className="whitespace-pre-wrap break-words text-[15.5px] leading-[1.6] text-[var(--text-primary)]">
          {text || m.content}
        </p>
      </div>
      <div className="flex items-center opacity-100 transition-opacity duration-150 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
        <ActionBtn
          label={copied ? "Copied" : "Copy prompt"}
          onClick={() => {
            navigator.clipboard?.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? CheckIcon : CopyIcon}
        </ActionBtn>
        <ActionBtn
          label="Edit prompt"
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

  return (
    <article ref={isLatest ? rowRef : undefined} className="dai-enter min-w-0">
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

      <div className="min-w-0">
        <RichMarkdown
          text={m.content}
          streaming={m.streaming && !isWorking}
          imageUrl={m.imageUrl}
          onOpenStudio={onOpenStudio}
        />
      </div>

      {!m.streaming && m.content && (
        <div className="-ml-2 mt-2 flex flex-wrap items-center gap-0.5">
          <ActionBtn label={copied ? "Copied" : "Copy response"} onClick={copyAll}>
            {copied ? CheckIcon : CopyIcon}
          </ActionBtn>
          <ActionBtn label="Good response" active={fb === "up"} onClick={() => rate("up")}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              {...IC}
              fill={fb === "up" ? "currentColor" : "none"}
            >
              <path d="M7 10v11H3V10Z" />
              <path d="M7 10l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8a2 2 0 0 1-2 1.7H7" />
            </svg>
          </ActionBtn>
          <ActionBtn label="Bad response" active={fb === "down"} onClick={() => rate("down")}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              {...IC}
              fill={fb === "down" ? "currentColor" : "none"}
            >
              <path d="M17 14V3h4v11Z" />
              <path d="M17 14l-4 8a3 3 0 0 1-3-3v-4H4.5a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 5.9 3H17" />
            </svg>
          </ActionBtn>
          {prompt && onRegenerate && (
            <ActionBtn label="Regenerate" onClick={() => onRegenerate(prompt)}>
              <svg width="16" height="16" viewBox="0 0 24 24" {...IC}>
                <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
                <path d="M3 21v-5h5" />
                <path d="M3 12A9 9 0 0 1 18.5 5.8L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
            </ActionBtn>
          )}
          <ActionBtn label="Share" onClick={share}>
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
    </article>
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
        const target = (
          users && users.length ? users[users.length - 1] : latestRowRef.current
        ) as HTMLElement;
        target.scrollIntoView({ behavior: "smooth", block: "start", inline: "nearest" });
      }
    }
  }, [messages]);

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");

  return (
    <div className="mx-auto flex w-full max-w-[780px] flex-col gap-7 px-4 pb-8 pt-5 sm:px-6 md:gap-8">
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
