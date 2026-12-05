import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent, type ChangeEvent } from "react";
import type { Mode } from "../hooks/useChat";
import { cn } from "../utils/cn";

type Props = {
  onSend: (text: string) => void;
  onStop?: () => void;
  busy: boolean;
  mode?: Mode | null;
  onMode?: (m: Mode | null) => void;
  onOpenStudio?: () => void;
};

const MODES: { id: Mode | null; label: string; hint: string }[] = [
  { id: null, label: "Auto", hint: "D’Ai chooses the best workflow" },
  { id: "Text", label: "Chat", hint: "Direct text answers" },
  { id: "Code", label: "Code", hint: "Live code & interactive prototypes" },
  { id: "Image", label: "Image", hint: "Generate visual artwork" },
];

const IC = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function buzz(ms: number | number[] = 8) {
  try {
    navigator.vibrate?.(ms);
  } catch {}
}

export function ChatInput({ onSend, onStop, busy, mode = null, onMode }: Props) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxH = Math.max(96, Math.min(window.innerWidth < 640 ? 150 : 220, Math.round(window.innerHeight * 0.32)));
    el.style.height = `${Math.min(maxH, Math.max(28, el.scrollHeight))}px`;
    el.style.overflowY = el.scrollHeight > maxH ? "auto" : "hidden";
  }, [value]);

  useEffect(() => {
    const onEdit = (e: Event) => {
      const t = (e as CustomEvent).detail?.text as string | undefined;
      if (t == null) return;
      setValue(t);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (el) {
          el.focus();
          el.setSelectionRange(t.length, t.length);
        }
      });
    };
    window.addEventListener("dai:edit", onEdit);
    return () => window.removeEventListener("dai:edit", onEdit);
  }, []);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) {
      onStop?.();
      return;
    }
    const trimmed = value.trim();
    if (!trimmed && !attachedImage) return;
    let finalPrompt = trimmed;
    if (attachedImage) {
      finalPrompt = `[UPLOADED_IMAGE: ${attachedImage}]\n${trimmed || "Analyze this image and generate the implementation."}`;
    }
    buzz(10);
    onSend(finalPrompt);
    setValue("");
    setAttachedImage(null);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && window.innerWidth >= 640) {
      e.preventDefault();
      submit();
    }
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setAttachedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const canSend = Boolean(value.trim() || attachedImage);

  return (
    <form
      onSubmit={submit}
      data-focused={focused ? "true" : "false"}
      className="dai-composer-shell mx-auto w-full max-w-[780px] rounded-[20px] px-3 pb-2.5 pt-2.5"
    >
      {attachedImage && (
        <div className="mb-2.5 flex items-center gap-2 px-1">
          <div className="relative">
            <img
              src={attachedImage}
              alt="Attached image preview"
              className="dai-img-frame h-16 w-16 rounded-xl object-cover"
            />
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              aria-label="Remove attached image"
              className="btn-press absolute -right-2 -top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-3)]"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" {...IC}>
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="px-1">
        <label htmlFor="dai-composer-input" className="sr-only">
          Message D’Ai
        </label>
        <textarea
          id="dai-composer-input"
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={busy ? "D’Ai is working…" : "Message D’Ai…"}
          enterKeyHint="send"
          className="dai-scroll block max-h-[220px] min-h-[32px] w-full min-w-0 resize-none bg-transparent py-1 text-[16px] leading-[1.5] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
          autoComplete="off"
        />
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              buzz();
              fileInputRef.current?.click();
            }}
            title="Attach an image for vision analysis"
            aria-label="Attach an image"
            className="btn-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" {...IC}>
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
            </svg>
          </button>

          {onMode && (
            <div
              role="group"
              aria-label="Workspace mode"
              className="flex min-w-0 items-center gap-1 overflow-x-auto py-0.5"
            >
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.label}
                    type="button"
                    title={m.hint}
                    aria-pressed={active}
                    onClick={() => {
                      buzz();
                      onMode(m.id);
                    }}
                    className={cn(
                      "btn-press h-9 shrink-0 cursor-pointer rounded-lg px-2.5 text-[13px] font-medium",
                      active
                        ? "border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                        : "border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {busy ? (
          <button
            type="button"
            onClick={() => {
              buzz([10, 20, 10]);
              onStop?.();
            }}
            title="Stop generating"
            aria-label="Stop generating"
            className="btn-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            <span className="h-3.5 w-3.5 rounded-[3px] bg-[var(--accent-ink)]" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send message"
            title="Send message"
            className={cn(
              "btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              canSend
                ? "cursor-pointer bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                : "cursor-not-allowed bg-[var(--bg-surface-2)] text-[var(--text-muted)]",
            )}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" {...IC} strokeWidth={2.2}>
              <path d="M12 19V5" />
              <path d="M5 12l7-7 7 7" />
            </svg>
          </button>
        )}
      </div>
    </form>
  );
}
