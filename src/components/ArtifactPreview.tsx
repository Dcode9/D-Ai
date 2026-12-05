import { useState, useEffect, useMemo, useRef } from "react";
import { wrapCodeInDaiSandboxedHtml } from "../lib/designSystemTemplate";
import { cn } from "../utils/cn";

type Props = {
  code: string;
  lang?: string;
  title?: string;
  onOpenStudio?: (code: string, title?: string) => void;
};

export function ArtifactPreview({
  code,
  lang = "html",
  title = "Interactive Preview",
  onOpenStudio,
}: Props) {
  const [activeTab, setActiveTab] = useState<"preview" | "code">("preview");
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const sandboxedHtml = useMemo(() => {
    return wrapCodeInDaiSandboxedHtml(code);
  }, [code]);

  const [previewBlobUrl, setPreviewBlobUrl] = useState<string>("");

  useEffect(() => {
    if (!sandboxedHtml) {
      setPreviewBlobUrl("");
      return;
    }
    const blob = new Blob([sandboxedHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    setPreviewBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [sandboxedHtml]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([sandboxedHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "artifact"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReload = () => {
    if (iframeRef.current) {
      iframeRef.current.srcdoc = sandboxedHtml;
    }
  };

  return (
    <div
      className={cn(
        "group relative my-4 flex w-full max-w-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[0_8px_28px_rgba(0,0,0,0.45)]",
        isFullscreen && "fixed inset-4 z-50 my-0 border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[0_0_80px_rgba(0,0,0,0.9)]",
      )}
    >
      {/* Toolbar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-code)] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-sans text-[14px] font-medium text-cream">{title}</span>
          <span className="rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-white/[.04] px-2 py-0.5 font-mono text-[11px] text-gold-2">
            {lang || "preview"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-sans">
          <div
            role="tablist"
            aria-label="Artifact view"
            className="flex items-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "preview"}
              onClick={() => setActiveTab("preview")}
              className={cn(
                "dai-press cursor-pointer rounded-[4px] px-2.5 py-1 text-[12px] font-medium",
                activeTab === "preview"
                  ? "bg-gold/20 text-cream"
                  : "text-[var(--text-muted)] hover:text-cream",
              )}
            >
              Preview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "code"}
              onClick={() => setActiveTab("code")}
              className={cn(
                "dai-press cursor-pointer rounded-[4px] px-2.5 py-1 text-[12px] font-medium",
                activeTab === "code"
                  ? "bg-gold/20 text-cream"
                  : "text-[var(--text-muted)] hover:text-cream",
              )}
            >
              Code
            </button>
          </div>

          {activeTab === "preview" && (
            <button
              type="button"
              onClick={handleReload}
              title="Refresh preview"
              aria-label="Refresh preview"
              className="dai-press flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-cream/70 hover:border-[var(--border-default)] hover:text-cream"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
            </button>
          )}

          {previewBlobUrl && (
            <a
              href={previewBlobUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open preview in new tab"
              className="dai-press inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-gold/15 px-2.5 text-[12px] font-medium text-cream hover:border-[var(--border-strong)] hover:bg-gold/25"
            >
              <span>Open tab</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>
          )}

          {onOpenStudio && (
            <button
              type="button"
              onClick={() => onOpenStudio(code, title)}
              title="Open in Code Studio"
              className="dai-press inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[12px] font-medium text-cream hover:border-[var(--border-default)]"
            >
              <span>Studio</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            title={copied ? "Code copied" : "Copy code"}
            aria-label={copied ? "Code copied" : "Copy code"}
            className="dai-press flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-cream/70 hover:border-[var(--border-default)] hover:text-cream"
          >
            {copied ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            title="Download HTML file"
            aria-label="Download HTML file"
            className="dai-press flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-cream/70 hover:border-[var(--border-default)] hover:text-cream"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="dai-press flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-cream/70 hover:border-[var(--border-default)] hover:text-cream"
          >
            {isFullscreen ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Viewport */}
      <div
        className={cn(
          "relative w-full bg-[var(--bg-code)]",
          isFullscreen ? "min-h-0 flex-1" : "h-[min(70dvh,620px)] min-h-[320px]",
        )}
      >
        <div
          className={cn(
            "h-full w-full transition-opacity duration-200",
            activeTab === "preview" ? "opacity-100" : "pointer-events-none hidden opacity-0",
          )}
        >
          <iframe
            ref={iframeRef}
            srcDoc={sandboxedHtml}
            title={title}
            sandbox="allow-scripts allow-forms allow-modals allow-popups"
            className="block h-full w-full max-w-full border-0 bg-white"
          />
        </div>

        {activeTab === "code" && (
          <div className="scroll-gold overscroll-contain h-full w-full overflow-auto p-4 font-mono text-[13px] leading-relaxed text-[#f0e6d2]">
            <pre className="whitespace-pre-wrap">
              <code>{code}</code>
            </pre>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="relative z-20 flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-code)] px-4 py-2 font-sans text-[12.5px]">
        <span className="text-[var(--text-muted)]">Sandboxed live preview</span>
        {previewBlobUrl && (
          <a
            href={previewBlobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-gold-2 underline decoration-gold/40 underline-offset-2 transition-colors hover:text-cream"
          >
            <span>Open full preview</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
        )}
      </div>
    </div>
  );
}
