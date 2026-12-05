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

const IC = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function buzz(ms: number | number[] = 8) {
  try {
    navigator.vibrate?.(ms);
  } catch {}
}

export function ChatInput({ onSend, onStop, busy }: Props) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);

  // Continuous auto-grow: follows text line by line, then scrolls past cap.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxH = Math.max(
      96,
      Math.min(window.innerWidth < 640 ? 150 : 220, Math.round(window.innerHeight * 0.32)),
    );
    el.style.height = `${Math.min(maxH, Math.max(28, el.scrollHeight))}px`;
    el.style.overflowY = el.scrollHeight > maxH ? "auto" : "hidden";
  }, [value]);

  // "Edit" on a past message drops its text back into the composer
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
      className={cn(
        "dai-glass-box relative mx-auto w-full max-w-[740px] rounded-[26px] border p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.42)] transition-[border-color,box-shadow] duration-150",
        focused
          ? "border-[var(--border-strong)] shadow-[0_8px_32px_rgba(0,0,0,0.52)]"
          : "border-[var(--border-default)]",
      )}
    >
      {attachedImage && (
        <div className="mb-2 flex px-1.5 pt-1">
          <div className="relative">
            <img
              src={attachedImage}
              alt="Attached image preview"
              className="dai-img-frame h-16 w-16 rounded-[14px] object-cover"
            />
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              aria-label="Remove attached image"
              className="dai-press absolute -right-1.5 -top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] text-cream hover:bg-[var(--bg-surface)]"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" {...IC} strokeWidth={2.2}>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="flex items-end gap-1.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
        <button
          type="button"
          onClick={() => {
            buzz();
            fileInputRef.current?.click();
          }}
          title="Attach an image"
          aria-label="Attach an image"
          className="dai-press flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-cream/65 hover:bg-white/[.07] hover:text-cream"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...IC}>
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-label="Message D'Ai"
          placeholder={busy ? "D’Ai is composing…" : "Ask anything, paste code, or describe an image"}
          enterKeyHint="send"
          className="scroll-gold block max-h-[220px] min-h-[28px] min-w-0 flex-1 resize-none self-center bg-transparent px-1 py-[9px] font-sans text-[16px] leading-[1.45] text-cream outline-none focus-visible:outline-none"
          autoComplete="off"
          spellCheck={false}
        />

        {busy ? (
          <button
            type="button"
            onClick={() => {
              buzz([10, 20, 10]);
              onStop?.();
            }}
            title="Stop generating"
            aria-label="Stop generating"
            className="dai-press flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-bright)] text-[var(--accent-ink)] hover:bg-cream"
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
              "dai-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              canSend
                ? "cursor-pointer bg-[var(--accent-bright)] text-[var(--accent-ink)] hover:bg-cream"
                : "cursor-not-allowed bg-white/[.08] text-cream/30",
            )}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" {...IC} strokeWidth={2.2}>
              <path d="M12 19V5" />
              <path d="M5 12l7-7 7 7" />
            </svg>
          </button>
        )}
      </div>
    </form>
  );
}
