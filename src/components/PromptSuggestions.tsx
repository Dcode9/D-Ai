import type { ReactNode } from "react";
import type { Conversation } from "../hooks/useChat";

type Props = {
  conversations: Conversation[];
  onSelectPrompt: (prompt: string) => void;
};

type Starter = {
  preview: string;
  prompt: string;
  icon: ReactNode;
};

const IC = {
  width: 15,
  height: 15,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const STARTERS: Starter[] = [
  {
    preview: "Create an image",
    prompt: "Make me a striking editorial illustration of a brass astrolabe resting on dark slate in warm morning light",
    icon: (
      <svg {...IC}>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="9" cy="9" r="1.5" />
        <path d="M21 15l-5-5L5 21" />
      </svg>
    ),
  },
  {
    preview: "Build a prototype",
    prompt: "Build a clean, keyboard-friendly focus timer in one self-contained HTML file",
    icon: (
      <svg {...IC}>
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
  },
  {
    preview: "Explain a concept",
    prompt: "Explain how black holes bend spacetime in clear, concrete terms",
    icon: (
      <svg {...IC}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
      </svg>
    ),
  },
  {
    preview: "Plan my day",
    prompt: "Help me plan a focused day; ask what I need to get done first",
    icon: (
      <svg {...IC}>
        <path d="M8 6h13" />
        <path d="M8 12h13" />
        <path d="M8 18h13" />
        <path d="M3 6h.01" />
        <path d="M3 12h.01" />
        <path d="M3 18h.01" />
      </svg>
    ),
  },
];

export function PromptSuggestions({ onSelectPrompt }: Props) {
  return (
    <div className="rise flex w-full flex-wrap items-center justify-center gap-2">
      {STARTERS.map((item) => (
        <button
          key={item.preview}
          type="button"
          onClick={() => {
            try {
              navigator.vibrate?.(8);
            } catch {}
            onSelectPrompt(item.prompt);
          }}
          className="dai-press inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface-subtle)] px-4 py-2 font-sans text-[14px] font-medium text-cream/90 hover:border-[var(--border-strong)] hover:bg-gold/10 hover:text-cream"
        >
          <span className="text-gold/85">{item.icon}</span>
          <span>{item.preview}</span>
        </button>
      ))}
    </div>
  );
}
