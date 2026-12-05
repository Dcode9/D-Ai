import { useState, useEffect, useRef, useMemo, type ChangeEvent } from "react";
import { wrapCodeInDaiSandboxedHtml } from "../lib/designSystemTemplate";
import { cn } from "../utils/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  initialCode?: string;
  title?: string;
  onSendToChat?: (prompt: string) => void;
};

const DEFAULT_STARTER_CODE = `<div class="dai-card" style="max-width: 520px; margin: 2rem auto;">
  <div class="dai-badge">Live sandbox</div>
  <h1 style="margin: 1rem 0 0.5rem;">D’Ai Code Studio</h1>
  <p style="margin-bottom: 1.5rem;">
    Edit HTML, CSS, and JavaScript on the left to see live output on the right.
  </p>
  <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
    <button class="dai-btn" onclick="console.log('Executed from D\\'Ai Code Studio')">
      Run action
    </button>
    <button class="dai-btn dai-btn-secondary" onclick="document.body.style.backgroundColor = document.body.style.backgroundColor === 'rgb(25, 24, 23)' ? '#121211' : '#191817'">
      Toggle ground
    </button>
  </div>
</div>`;

const IC = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function CodeStudio({
  open,
  onClose,
  initialCode,
  title = "Code Studio",
  onSendToChat,
}: Props) {
  const [code, setCode] = useState<string>(initialCode || DEFAULT_STARTER_CODE);
  const [activeTab, setActiveTab] = useState<"split" | "editor" | "preview">("split");
  const [copied, setCopied] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [logs, setLogs] = useState<
    Array<{ type: "log" | "warn" | "error"; text: string; time: string }>
  >([]);
  const [showLogs, setShowLogs] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
    }
  }, [initialCode]);

  const sandboxedHtml = useMemo(() => {
    const raw = wrapCodeInDaiSandboxedHtml(code);
    const consoleInterceptor = `
      <script>
        (function() {
          const sendLog = (type, args) => {
            try {
              const msg = Array.from(args).map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
              window.parent.postMessage({ type: 'dai:studio-log', logType: type, text: msg, time: new Date().toLocaleTimeString() }, '*');
            } catch (_) {}
          };
          const oLog = console.log, oWarn = console.warn, oErr = console.error;
          console.log = function() { sendLog('log', arguments); oLog.apply(console, arguments); };
          console.warn = function() { sendLog('warn', arguments); oWarn.apply(console, arguments); };
          console.error = function() { sendLog('error', arguments); oErr.apply(console, arguments); };
          window.onerror = function(msg, url, line) { sendLog('error', [msg + ' (line ' + line + ')']); };
        })();
      </script>
    `;
    return raw.replace("<head>", `<head>${consoleInterceptor}`);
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

  useEffect(() => {
    const handleMsg = (e: MessageEvent) => {
      if (e.data?.type === "dai:studio-log") {
        setLogs((prev) => [
          ...prev.slice(-50),
          { type: e.data.logType || "log", text: e.data.text, time: e.data.time },
        ]);
      }
    };
    window.addEventListener("message", handleMsg);
    return () => window.removeEventListener("message", handleMsg);
  }, []);

  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const lineCount = useMemo(() => code.split("\n").length, [code]);

  if (!open) return null;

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
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "code-studio"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRefresh = () => {
    if (iframeRef.current) {
      iframeRef.current.srcdoc = sandboxedHtml;
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (
      file.type.startsWith("text/") ||
      /\.(html|htm|js|jsx|ts|tsx|css|json|svg)$/i.test(file.name)
    ) {
      try {
        const text = await file.text();
        setCode(text);
        setLogs((prev) => [
          ...prev,
          { type: "log", text: `Loaded file: ${file.name}`, time: new Date().toLocaleTimeString() },
        ]);
      } catch (err: any) {
        alert("Failed to read code file: " + err.message);
      }
      return;
    }

    if (file.type.startsWith("image/")) {
      setIsUploading(true);
      setUploadStatus("Analyzing image with vision model…");

      try {
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = reader.result as string;

          try {
            const visionPrompt = `You are D'Ai Studio. Analyze this user-uploaded mockup, wireframe, or design image.
Generate complete, production-grade, self-contained HTML, CSS, and JavaScript that faithfully implements this design.
Output ONLY the clean HTML document inside a \`\`\`html code block. No unnecessary pleasantries.`;

            const res = await fetch("/api/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                messages: [
                  {
                    role: "user",
                    content: [
                      { type: "text", text: visionPrompt },
                      { type: "image_url", image_url: { url: dataUrl } },
                    ],
                  },
                ],
                stream: false,
                is_code: true,
                max_tokens: 16384,
              }),
            });

            if (!res.ok) {
              throw new Error(`Vision API returned HTTP ${res.status}`);
            }

            const data = await res.json();
            const choiceContent =
              data.choices?.[0]?.message?.content || (typeof data === "string" ? data : "");

            const codeMatch = choiceContent.match(/```(?:html|htm|xml)?\s*([\s\S]*?)```/i);
            const extractedCode = codeMatch ? codeMatch[1].trim() : choiceContent.trim();

            if (extractedCode) {
              setCode(extractedCode);
              setLogs((prev) => [
                ...prev,
                {
                  type: "log",
                  text: `Generated code from ${file.name}`,
                  time: new Date().toLocaleTimeString(),
                },
              ]);
            }

            if (onSendToChat) {
              onSendToChat(`[UPLOADED_IMAGE: ${dataUrl}]\nRecreated this design in Code Studio.`);
            }
          } catch (apiErr: any) {
            console.error("Vision Upload Error:", apiErr);
            alert("Vision processing failed: " + apiErr.message);
          } finally {
            setIsUploading(false);
            setUploadStatus("");
          }
        };
        reader.readAsDataURL(file);
      } catch (err: any) {
        setIsUploading(false);
        setUploadStatus("");
        alert("File reading failed: " + err.message);
      }
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-[var(--bg-scrim)]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="dai-enter fixed inset-y-0 right-0 z-50 flex w-full max-w-[960px] flex-col border-l border-[var(--border-default)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[var(--shadow-overlay)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="truncate font-display text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              {title}
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              Live HTML, CSS, and JavaScript sandbox
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-0.5">
              {(["split", "editor", "preview"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  aria-pressed={activeTab === tab}
                  className={cn(
                    "btn-press min-h-[36px] cursor-pointer rounded-lg px-3 text-[13px] font-medium capitalize",
                    activeTab === tab
                      ? "bg-[var(--bg-surface-3)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {tab === "preview" ? "Output" : tab}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Code Studio"
              className="btn-press flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" {...IC}>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.html,.js,.jsx,.ts,.tsx,.css,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="btn-press flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] disabled:opacity-50"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" {...IC}>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
              </svg>
              <span>{isUploading ? "Analyzing…" : "Import file or image"}</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              className="btn-press flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-[13px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" {...IC}>
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
              <span>Run</span>
            </button>

            {previewBlobUrl && (
              <a
                href={previewBlobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <span>Open tab</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setShowLogs(!showLogs)}
              aria-pressed={showLogs}
              className={cn(
                "btn-press flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium",
                showLogs
                  ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <span className="tabular-nums font-mono text-[12px]">Logs ({logs.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="btn-press min-h-[40px] cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="btn-press min-h-[40px] cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Download
            </button>
          </div>
        </div>

        {isUploading && (
          <div
            role="status"
            className="border-b border-[var(--accent-border)] bg-[var(--accent-soft)] px-5 py-2 text-[13px] text-[var(--accent-hover)]"
          >
            {uploadStatus}
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
          {(activeTab === "split" || activeTab === "editor") && (
            <div
              className={cn(
                "flex min-h-0 min-w-0 flex-col border-b border-[var(--border-subtle)] bg-[var(--bg-code)] md:border-b-0 md:border-r",
                activeTab === "split" ? "h-1/2 w-full md:h-full md:w-1/2" : "h-full w-full",
              )}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-[12.5px]">
                <span className="font-medium text-[var(--text-primary)]">Source</span>
                <span className="tabular-nums font-mono text-[11.5px] text-[var(--text-muted)]">
                  {lineCount} lines, {code.length} chars
                </span>
              </div>

              <div className="relative flex min-h-0 flex-1 overflow-hidden">
                <div
                  ref={lineNumbersRef}
                  className="tabular-nums w-12 shrink-0 select-none overflow-hidden border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 pr-2.5 text-right font-mono text-[12.5px] leading-[1.65] text-[var(--text-muted)]"
                  aria-hidden="true"
                >
                  {Array.from({ length: lineCount }).map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>

                <label htmlFor="dai-studio-editor" className="sr-only">
                  Source code editor
                </label>
                <textarea
                  id="dai-studio-editor"
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onScroll={handleScroll}
                  spellCheck={false}
                  className="dai-scroll h-full w-full min-w-0 resize-none bg-transparent p-3 font-mono text-[13.5px] leading-[1.65] text-[var(--text-primary)] outline-none"
                  placeholder="Write HTML, CSS, or JavaScript…"
                />
              </div>
            </div>
          )}

          {(activeTab === "split" || activeTab === "preview") && (
            <div
              className={cn(
                "flex min-h-0 min-w-0 flex-col bg-[var(--bg-canvas)]",
                activeTab === "split" ? "h-1/2 w-full md:h-full md:w-1/2" : "h-full w-full",
              )}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-[12.5px]">
                <span className="font-medium text-[var(--text-primary)]">Sandboxed preview</span>
                <span className="font-mono text-[11.5px] text-[var(--status-success)]">Active</span>
              </div>

              <div className="relative min-h-0 flex-1">
                <iframe
                  ref={iframeRef}
                  srcDoc={sandboxedHtml}
                  title="D’Ai Code Studio Preview"
                  sandbox="allow-scripts allow-forms allow-modals allow-popups"
                  className="h-full w-full border-0 bg-[var(--bg-canvas)]"
                />
              </div>
            </div>
          )}
        </div>

        {showLogs && (
          <div className="max-h-48 border-t border-[var(--border-default)] bg-[var(--bg-code)] p-3 font-mono text-[12px]">
            <div className="mb-2 flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5 text-[12px] text-[var(--text-secondary)]">
              <span>Console output</span>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="btn-press cursor-pointer rounded px-2 py-0.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Clear
              </button>
            </div>
            <div className="dai-scroll max-h-32 space-y-1 overflow-y-auto">
              {logs.length === 0 ? (
                <div className="text-[var(--text-muted)]">No console output yet.</div>
              ) : (
                logs.map((l, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "flex items-start gap-2",
                      l.type === "error"
                        ? "text-[var(--status-danger)]"
                        : l.type === "warn"
                          ? "text-[var(--accent-hover)]"
                          : "text-[var(--text-primary)]",
                    )}
                  >
                    <span className="tabular-nums shrink-0 text-[11px] text-[var(--text-muted)]">
                      {l.time}
                    </span>
                    <span className="flex-1 break-all">{l.text}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
