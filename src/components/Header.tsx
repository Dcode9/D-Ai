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
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function IconBtn({
  label,
  onClick,
  active,
  expanded,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  expanded?: boolean;
  children: React.ReactNode;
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
      aria-expanded={expanded}
      title={label}
      className={cn(
        "dai-press relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-cream/80 hover:bg-white/[.07] hover:text-cream",
        active && "bg-gold/15 text-[#fff3d6]",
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
  historyOpen,
  memoryCount,
  user,
}: Props) {
  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const userName = user?.user_metadata?.full_name || user?.user_metadata?.name || "Account";

  return (
    <header
      className="dai-glass-top absolute inset-x-0 top-0 z-20"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="flex h-[56px] items-center justify-between px-2.5 sm:px-4">
        <div className="flex items-center gap-1">
          <IconBtn label="Chat history" onClick={onHistory} active={historyOpen} expanded={historyOpen}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...IC}>
              <path d="M4 7h16" />
              <path d="M4 12h10" />
              <path d="M4 17h16" />
            </svg>
          </IconBtn>
          <IconBtn label="New chat" onClick={onNewChat}>
            <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" {...IC}>
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </IconBtn>
        </div>

        <span
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 select-none font-display text-[28px] leading-none tracking-[-0.01em] text-cream"
          aria-hidden="true"
        >
          D’Ai
        </span>

        <div className="flex items-center gap-1">
          <IconBtn
            label={memoryCount > 0 ? `Memory (${memoryCount} saved)` : "Memory"}
            onClick={onMemory}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" {...IC}>
              <path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V4a3 3 0 0 0-3 0Z" />
              <path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1" />
            </svg>
            {memoryCount > 0 && (
              <span className="tabular-nums absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold px-1 font-mono text-[10px] font-medium text-ink">
                {memoryCount}
              </span>
            )}
          </IconBtn>
          <IconBtn label={user ? `Account (${userName})` : "Sign in"} onClick={onAccount}>
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt=""
                className="dai-img-frame h-7 w-7 rounded-full object-cover"
              />
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" {...IC}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            )}
          </IconBtn>
        </div>
      </div>
      <div className="h-px bg-[var(--border-subtle)]" />
    </header>
  );
}
