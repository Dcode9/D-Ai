import { useState, useEffect, useMemo, useRef } from "react";
import { wrapCodeInDaiSandboxedHtml } from "../lib/designSystemTemplate";
import { cn } from "../utils/cn";

type Props = {
  code: string;
  lang?: string;
  title?: string;
  onOpenStudio?: (code: string, title?: string) => void;
};

const IC = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function ArtifactPreview({
  code,
  lang = "html",
  title = "Interactive preview",
  onOpenStudio,
}: Props) {
  const [activeTab, setActiveTab] = useState<"preview" | "code">("preview");
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const sandboxedHtml = useMemo(() => wrapCodeInDaiSandboxedHtml(code), [code]);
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
        "my-4 flex w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]",
        isFullscreen && "fixed inset-4 z-50 my-0 shadow-[var(--shadow-overlay)]",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
            {title}
          </span>
          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-2 py-0.5 font-mono text-[11.5px] text-[var(--text-secondary)]">
            {lang || "html"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              aria-pressed={activeTab === "preview"}
              className={cn(
                "btn-press min-h-[34px] cursor-pointer rounded-md px-2.5 text-[12.5px] font-medium",
                activeTab === "preview"
                  ? "bg-[var(--bg-surface-3)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              Output
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("code")}
              aria-pressed={activeTab === "code"}
              className={cn(
                "btn-press min-h-[34px] cursor-pointer rounded-md px-2.5 text-[12.5px] font-medium",
                activeTab === "code"
                  ? "bg-[var(--bg-surface-3)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              Code
            </button>
          </div>

          {activeTab === "preview" && (
            <button
              type="button"
              onClick={handleReload}
              title="Reload preview"
              aria-label="Reload preview"
              className="btn-press flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" {...IC}>
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
            </button>
          )}

          {onOpenStudio && (
            <button
              type="button"
              onClick={() => onOpenStudio(code, title)}
              title="Open in Code Studio"
              className="btn-press flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-3 text-[12.5px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-hover)]"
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
            onClick={handleCopy}
            title={copied ? "Copied" : "Copy code"}
            aria-label={copied ? "Code copied" : "Copy code"}
            className="btn-press flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
          >
            {copied ? (
              <svg width="15" height="15" viewBox="0 0 24 24" {...IC} strokeWidth={2.2} className="text-[var(--status-success)]">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" {...IC}>
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            title="Download HTML"
            aria-label="Download HTML"
            className="btn-press flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" {...IC}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="btn-press flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
          >
            {isFullscreen ? (
              <svg width="15" height="15" viewBox="0 0 24 24" {...IC}>
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" {...IC}>
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div
        className={cn(
          "relative w-full bg-[var(--bg-canvas)]",
          isFullscreen ? "min-h-0 flex-1" : "h-[min(68vh,560px)] min-h-[300px]",
        )}
      >
        <div
          className={cn(
            "h-full w-full transition-opacity duration-150",
            activeTab === "preview" ? "opacity-100" : "pointer-events-none hidden opacity-0",
          )}
        >
          <iframe
            ref={iframeRef}
            srcDoc={sandboxedHtml}
            title={title}
            sandbox="allow-scripts allow-forms allow-modals allow-popups"
            className="block h-full w-full max-w-full border-0 bg-[var(--bg-canvas)]"
          />
        </div>

        {activeTab === "code" && (
          <div className="dai-scroll h-full w-full overflow-auto bg-[var(--bg-code)] p-4 font-mono text-[13px] leading-[1.6] text-[var(--text-primary)]">
            <pre className="whitespace-pre-wrap">
              <code>{code}</code>
            </pre>
          </div>
        )}
      </div>

      {previewBlobUrl && (
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-[12.5px]">
          <span className="text-[var(--text-muted)]">Sandboxed live output</span>
          <a
            href={previewBlobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--accent-hover)] underline underline-offset-3 hover:text-[var(--text-primary)]"
          >
            Open in new tab
          </a>
        </div>
      )}
    </div>
  );
}
