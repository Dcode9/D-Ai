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

const DEFAULT_STARTER_CODE = `<div class="dai-card" style="max-width: 540px; margin: 2rem auto; text-align: center;">
  <div class="dai-badge">Prototype</div>
  <h1 style="margin: 1rem 0 0.5rem;">Code Studio</h1>
  <p style="margin-bottom: 1.5rem;">
    Edit HTML, CSS, and JavaScript here to see changes render live.
  </p>
  <div style="display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap;">
    <button class="dai-btn" onclick="console.log('Executed from D\\'Ai Studio')">
      Run action
    </button>
    <button class="dai-btn dai-btn-secondary" onclick="document.body.style.background = document.body.style.background === 'rgb(30, 28, 25)' ? '#161513' : '#1e1c19'">
      Toggle surface
    </button>
  </div>
</div>`;

export function CodeStudio({ open, onClose, initialCode, title = "Code Studio", onSendToChat }: Props) {
  const [code, setCode] = useState<string>(initialCode || DEFAULT_STARTER_CODE);
  const [activeTab, setActiveTab] = useState<"split" | "editor" | "preview">("split");
  const [copied, setCopied] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [logs, setLogs] = useState<Array<{ type: "log" | "warn" | "error"; text: string; time: string }>>([]);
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

    if (file.type.startsWith("text/") || /\.(html|htm|js|jsx|ts|tsx|css|json|svg)$/i.test(file.name)) {
      try {
        const text = await file.text();
        setCode(text);
        setLogs((prev) => [
          ...prev,
          { type: "log", text: `Loaded file: ${file.name}`, time: new Date().toLocaleTimeString() },
        ]);
      } catch (err: any) {
        setLogs((prev) => [
          ...prev,
          { type: "error", text: `Unable to read file: ${err.message}`, time: new Date().toLocaleTimeString() },
        ]);
      }
      return;
    }

    if (file.type.startsWith("image/")) {
      setIsUploading(true);
      setUploadStatus("Analyzing mockup image…");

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
            setLogs((prev) => [
              ...prev,
              { type: "error", text: `Vision processing failed: ${apiErr.message}`, time: new Date().toLocaleTimeString() },
            ]);
            setShowLogs(true);
          } finally {
            setIsUploading(false);
            setUploadStatus("");
          }
        };
        reader.readAsDataURL(file);
      } catch (err: any) {
        setIsUploading(false);
        setUploadStatus("");
        setLogs((prev) => [
          ...prev,
          { type: "error", text: `File reading failed: ${err.message}`, time: new Date().toLocaleTimeString() },
        ]);
        setShowLogs(true);
      }
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-[var(--bg-overlay)] backdrop-blur-[2px] transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="overscroll-contain fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-full max-w-[920px] flex-col border-l border-[var(--border-default)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[-12px_0_48px_rgba(0,0,0,0.65)]"
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div>
            <h2 className="font-display text-[24px] leading-tight text-cream">{title}</h2>
            <p className="font-sans text-[12.5px] text-[var(--text-muted)]">
              Live HTML, CSS, and JavaScript sandbox
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              role="tablist"
              aria-label="Studio layout"
              className="flex items-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-code)] p-0.5 font-sans"
            >
              {(["split", "editor", "preview"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "dai-press cursor-pointer rounded-[4px] px-3 py-1 text-[12.5px] font-medium capitalize",
                    activeTab === tab
                      ? "bg-gold/20 text-cream"
                      : "text-[var(--text-muted)] hover:text-cream",
                  )}
                >
                  {tab === "preview" ? "Sandbox" : tab}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Code Studio"
              className="dai-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-cream/65 hover:bg-white/[.07] hover:text-cream"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-code)] px-5 py-2.5 font-sans">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.html,.js,.jsx,.ts,.tsx,.css,.json"
              onChange={handleFileUpload}
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="dai-press inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-gold/12 px-3 text-[12.5px] font-medium text-cream hover:border-[var(--border-strong)] hover:bg-gold/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
              </svg>
              <span>{isUploading ? "Analyzing…" : "Upload file"}</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              className="dai-press inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[12.5px] font-medium text-cream/85 hover:border-[var(--border-default)] hover:text-cream"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
              <span>Run</span>
            </button>

            {previewBlobUrl && (
              <a
                href={previewBlobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="dai-press inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-gold/15 px-3 text-[12.5px] font-medium text-cream hover:border-[var(--border-strong)] hover:bg-gold/25"
              >
                <span>Open tab</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            )}

            <button
              type="button"
              onClick={() => setShowLogs(!showLogs)}
              aria-expanded={showLogs}
              className={cn(
                "dai-press inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius-xs)] border px-2.5 text-[12.5px] font-medium",
                showLogs
                  ? "border-[var(--border-strong)] bg-gold/20 text-cream"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-default)] hover:text-cream",
              )}
            >
              <span className="font-mono text-[11px]" aria-hidden="true">
                &gt;_
              </span>
              <span className="tabular-nums">Console ({logs.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="dai-press inline-flex h-8 cursor-pointer items-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[12.5px] text-cream/85 hover:border-[var(--border-default)] hover:text-cream"
            >
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="dai-press inline-flex h-8 cursor-pointer items-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[12.5px] text-cream/85 hover:border-[var(--border-default)] hover:text-cream"
            >
              Download
            </button>
          </div>
        </div>

        {isUploading && (
          <div role="status" className="border-b border-[var(--border-default)] bg-gold/10 px-5 py-2 font-sans text-[13px] text-gold-2">
            {uploadStatus}
          </div>
        )}

        {/* Main Panes */}
        <div className="mx-4 my-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-code)] md:flex-row">
          {(activeTab === "split" || activeTab === "editor") && (
            <div
              className={cn(
                "relative flex min-h-0 flex-col border-b border-[var(--border-subtle)] md:border-b-0 md:border-r",
                activeTab === "split" ? "h-1/2 w-full md:h-full md:w-1/2" : "h-full w-full",
              )}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 font-sans text-[12px]">
                <span className="font-medium text-cream">Source editor</span>
                <div className="tabular-nums flex items-center gap-3 font-mono text-[11.5px] text-[var(--text-muted)]">
                  <span>{lineCount} lines</span>
                  <span>{code.length} chars</span>
                </div>
              </div>

              <div className="relative flex min-h-0 flex-1 overflow-hidden">
                <div
                  ref={lineNumbersRef}
                  className="tabular-nums w-12 shrink-0 select-none overflow-hidden border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]/40 py-3 pr-2.5 text-right font-mono text-[13px] leading-[1.65] text-[var(--text-muted)]/60"
                  aria-hidden="true"
                >
                  {Array.from({ length: lineCount }).map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>

                <textarea
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onScroll={handleScroll}
                  spellCheck={false}
                  aria-label="Source code editor"
                  className="scroll-gold overscroll-contain h-full w-full resize-none bg-transparent p-3 font-mono text-[13px] leading-[1.65] text-[#f4edd9] outline-none focus-visible:outline-none"
                  placeholder="Paste or write HTML, CSS, or JavaScript here…"
                />
              </div>
            </div>
          )}

          {(activeTab === "split" || activeTab === "preview") && (
            <div
              className={cn(
                "relative flex min-h-0 flex-col bg-[var(--bg-canvas)]",
                activeTab === "split" ? "h-1/2 w-full md:h-full md:w-1/2" : "h-full w-full",
              )}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 font-sans text-[12px]">
                <span className="font-medium text-cream">Live sandbox</span>
                <span className="font-mono text-[11.5px] text-[var(--status-success)]">Ready</span>
              </div>

              <div className="relative min-h-0 flex-1">
                <iframe
                  ref={iframeRef}
                  srcDoc={sandboxedHtml}
                  title="D'Ai Code Studio Preview"
                  sandbox="allow-scripts allow-forms allow-modals allow-popups"
                  className="h-full w-full border-0 bg-[var(--bg-canvas)]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Console Logs Drawer */}
        {showLogs && (
          <div className="mx-4 mb-3 max-h-44 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-code)] p-3 font-mono text-[12px]">
            <div className="mb-2 flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5 font-sans text-[12px]">
              <span className="font-medium text-cream">Console output</span>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="dai-press cursor-pointer text-[12px] text-[var(--text-muted)] hover:text-cream"
              >
                Clear
              </button>
            </div>
            <div className="scroll-gold overscroll-contain max-h-28 space-y-1 overflow-y-auto">
              {logs.length === 0 ? (
                <div className="font-sans text-[12.5px] text-[var(--text-muted)]">
                  No console messages yet.
                </div>
              ) : (
                logs.map((l, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "flex items-start gap-2.5",
                      l.type === "error"
                        ? "text-[var(--status-danger)]"
                        : l.type === "warn"
                          ? "text-[var(--status-warn)]"
                          : "text-[var(--text-secondary)]",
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
