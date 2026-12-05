import type { ReactNode } from "react";
import { cn } from "../utils/cn";

type Props = {
  onHistory: () => void;
  onNewChat: () => void;
  onMemory: () => void;
  onAccount: () => void;
  onStudio?: () => void;
  onApps?: () => void;
  appsOpen?: boolean;
  historyOpen: boolean;
  studioOpen?: boolean;
  memoryCount: number;
  user: any;
};

const IC = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function IconBtn({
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
      aria-label={label}
      aria-pressed={active || undefined}
      title={label}
      className={cn(
        "btn-press relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]",
        active && "bg-[var(--bg-surface-3)] text-[var(--text-primary)]",
      )}
    >
      {children}
    </button>
  );
}

export function Header({
  onHistory,
  onNewChat,
  onMemory,
  onAccount,
  onStudio,
  historyOpen,
  studioOpen = false,
  memoryCount,
  user,
}: Props) {
  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;

  return (
    <header
      className="dai-header-bar absolute inset-x-0 top-0 z-20"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-2 sm:px-4">
        <div className="flex items-center gap-1">
          <IconBtn label="Chat history" onClick={onHistory} active={historyOpen}>
            <svg width="20" height="20" viewBox="0 0 24 24" {...IC}>
              <path d="M4 7h16" />
              <path d="M4 12h11" />
              <path d="M4 17h16" />
            </svg>
          </IconBtn>
          <IconBtn label="New chat" onClick={onNewChat}>
            <svg width="19" height="19" viewBox="0 0 24 24" {...IC}>
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </IconBtn>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          aria-label="D’Ai — start a new chat"
          className="btn-press flex h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]"
        >
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] font-mono text-[12px] font-medium text-[var(--accent-hover)]"
            aria-hidden="true"
          >
            D
          </span>
          <span className="font-display text-[17px] font-semibold tracking-[-0.02em]">D’Ai</span>
        </button>

        <div className="flex items-center gap-1">
          {onStudio && (
            <IconBtn label="Code Studio" onClick={onStudio} active={studioOpen}>
              <svg width="19" height="19" viewBox="0 0 24 24" {...IC}>
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
            </IconBtn>
          )}
          <IconBtn label="Personal memory" onClick={onMemory}>
            <svg width="19" height="19" viewBox="0 0 24 24" {...IC}>
              <path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V4a3 3 0 0 0-3 0Z" />
              <path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1" />
            </svg>
            {memoryCount > 0 && (
              <span className="tabular-nums absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[10px] font-medium text-[var(--accent-ink)]">
                {memoryCount}
              </span>
            )}
          </IconBtn>
          <IconBtn label={user ? "Account settings" : "Sign in"} onClick={onAccount}>
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Account avatar"
                className="dai-img-frame h-7 w-7 rounded-full object-cover"
              />
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" {...IC}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            )}
          </IconBtn>
        </div>
      </div>
    </header>
  );
}
