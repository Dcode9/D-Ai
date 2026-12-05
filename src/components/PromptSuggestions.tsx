import type { ReactNode } from "react";
import type { Conversation } from "../hooks/useChat";

type Props = {
  conversations: Conversation[];
  onSelectPrompt: (prompt: string) => void;
};

type StarterItem = {
  title: string;
  subtitle: string;
  prompt: string;
  icon: ReactNode;
};

const IC = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const STARTERS: StarterItem[] = [
  {
    title: "Generate visual",
    subtitle: "Architectural concept or editorial artwork",
    prompt: "Create a crisp architectural photograph of a minimalist timber studio in morning mist",
    icon: (
      <svg {...IC}>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    ),
  },
  {
    title: "Prototype in code",
    subtitle: "Interactive single-file HTML/JS workspace",
    prompt: "Build a focused Pomodoro timer and task list in a single clean HTML file",
    icon: (
      <svg {...IC}>
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
  },
  {
    title: "Research & explain",
    subtitle: "Clear breakdown with equations or sources",
    prompt: "Explain how transformer attention mechanisms work with a clear intuition and key equation",
    icon: (
      <svg {...IC}>
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
  },
  {
    title: "Plan a workflow",
    subtitle: "Structure tasks, milestones, and priorities",
    prompt: "Help me structure a realistic plan for my work today—start by asking my top three priorities",
    icon: (
      <svg {...IC}>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
];

export function PromptSuggestions({ onSelectPrompt }: Props) {
  return (
    <div className="dai-enter grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
      {STARTERS.map((item) => (
        <button
          key={item.title}
          type="button"
          onClick={() => {
            try {
              navigator.vibrate?.(8);
            } catch {}
            onSelectPrompt(item.prompt);
          }}
          className="btn-press group flex min-h-[72px] min-w-0 cursor-pointer items-start gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 text-left hover:border-[var(--border-default)] hover:bg-[var(--bg-surface-2)]"
        >
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--text-secondary)] group-hover:border-[var(--accent-border)] group-hover:text-[var(--accent-hover)]">
            {item.icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-medium text-[var(--text-primary)]">
              {item.title}
            </span>
            <span className="mt-0.5 block line-clamp-2 text-[13px] leading-[1.45] text-[var(--text-secondary)]">
              {item.subtitle}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
