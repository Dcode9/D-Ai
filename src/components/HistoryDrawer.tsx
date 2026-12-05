import { useState, useMemo } from "react";
import type { Conversation } from "../hooks/useChat";
import { cn } from "../utils/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string | null;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onNewChat?: () => void;
  onMemory?: () => void;
  memoryCount?: number;
};

export function HistoryDrawer({
  open,
  onClose,
  conversations,
  activeId,
  onOpen,
  onDelete,
  onNewChat,
  onMemory,
  memoryCount = 0,
}: Props) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const titleMatch = (c.title || "").toLowerCase().includes(q);
      const contentMatch = (c.messages || []).some((m) =>
        (m.content || "").toLowerCase().includes(q),
      );
      return titleMatch || contentMatch;
    });
  }, [conversations, searchQuery]);

  const groups = useMemo(() => {
    const day = 86400000;
    const startToday = new Date(new Date().toDateString()).getTime();
    const order = ["Today", "Yesterday", "Previous 7 days", "Previous 30 days", "Older"];
    const map = new Map<string, Conversation[]>();
    [...filteredConversations]
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .forEach((c) => {
        const t = c.createdAt || 0;
        const g =
          t >= startToday
            ? "Today"
            : t >= startToday - day
              ? "Yesterday"
              : t >= startToday - 7 * day
                ? "Previous 7 days"
                : t >= startToday - 30 * day
                  ? "Previous 30 days"
                  : "Older";
        map.set(g, [...(map.get(g) || []), c]);
      });
    return order.filter((g) => map.has(g)).map((g) => ({ label: g, items: map.get(g)! }));
  }, [filteredConversations]);

  return (
    <>
      <div
        className={cn(
          "absolute inset-0 z-30 bg-[var(--bg-overlay)] backdrop-blur-[2px] transition-opacity duration-200",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Chat history"
        aria-hidden={!open}
        className={cn(
          "overscroll-contain absolute left-0 top-0 z-40 flex h-full w-[min(330px,86vw)] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[8px_0_40px_rgba(0,0,0,.55)] transition-transform duration-300 ease-[var(--ease-out)]",
          open ? "translate-x-0" : "-translate-x-full pointer-events-none",
        )}
      >
        <div className="flex items-center gap-2 px-3 pb-2 pt-3">
          <div className="relative flex min-w-0 flex-1 items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-white/[.04] transition-colors focus-within:border-[var(--border-strong)]">
            <svg
              className="ml-3 h-4 w-4 shrink-0 text-cream/50"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <label htmlFor="dai-history-search" className="sr-only">
              Search chats
            </label>
            <input
              id="dai-history-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats"
              className="h-10 w-full bg-transparent px-2.5 font-sans text-[16px] text-cream outline-none focus-visible:outline-none sm:text-[14.5px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="dai-press mr-1.5 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-cream/55 hover:bg-white/[.07] hover:text-cream"
                aria-label="Clear search"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat history"
            className="dai-press flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-cream/65 hover:bg-white/[.07] hover:text-cream"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {onNewChat && (
          <button
            type="button"
            onClick={() => {
              try {
                navigator.vibrate?.(8);
              } catch {}
              onNewChat();
              onClose();
            }}
            className="dai-press mx-3 mb-2 flex h-11 cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-white/[.03] px-3 font-sans text-[14.5px] font-medium text-cream hover:border-[var(--border-default)] hover:bg-white/[.06]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            <span>New chat</span>
          </button>
        )}

        <div className="scroll-gold overscroll-contain min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {conversations.length === 0 && (
            <div className="mx-2 mt-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-white/[.02] p-4">
              <p className="font-sans text-[14px] font-medium text-cream">No chats yet</p>
              <p className="mt-1 font-sans text-[13px] leading-relaxed text-[var(--text-muted)]">
                Start a conversation and it will be saved here automatically.
              </p>
            </div>
          )}
          {conversations.length > 0 && filteredConversations.length === 0 && (
            <div className="mx-2 mt-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-white/[.02] p-4">
              <p className="font-sans text-[13.5px] leading-relaxed text-[var(--text-muted)]">
                No chats matching “{searchQuery}”.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="dai-press mt-2.5 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--border-default)] px-2.5 py-1 font-sans text-[12.5px] font-medium text-gold-2 hover:bg-gold/10"
              >
                Clear search
              </button>
            </div>
          )}

          {groups.map((g) => (
            <div key={g.label} className="mb-2">
              <div className="px-3 pb-1 pt-3 font-sans text-[12px] font-medium text-[var(--text-muted)]">
                {g.label}
              </div>
              <ul className="space-y-0.5">
                {g.items.map((c) => (
                  <li key={c.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => {
                        onOpen(c.id);
                        onClose();
                      }}
                      className={cn(
                        "block w-full cursor-pointer rounded-[var(--radius-sm)] px-3 py-2.5 pr-10 text-left transition-colors",
                        c.id === activeId
                          ? "bg-white/[.09] text-cream"
                          : "text-cream/85 hover:bg-white/[.05] hover:text-cream",
                      )}
                    >
                      <span className="line-clamp-1 font-sans text-[14.5px]">
                        {c.title || "New chat"}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete chat ${c.title || "New chat"}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(c.id);
                      }}
                      className="dai-press absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-cream/35 hover:bg-white/[.08] hover:text-[var(--status-danger)] md:text-transparent md:group-hover:text-cream/55 md:focus-visible:text-cream"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 6h18" />
                        <path d="M8 6V4h8v2" />
                        <path d="M6 6l1 14h10l1-14" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {onMemory && (
          <button
            type="button"
            onClick={() => {
              try {
                navigator.vibrate?.(8);
              } catch {}
              onMemory();
              onClose();
            }}
            className="dai-press mx-3 mb-3 mt-1 flex h-11 shrink-0 cursor-pointer items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-white/[.02] px-3.5 font-sans text-[14px] text-cream/90 hover:border-[var(--border-default)] hover:bg-white/[.05]"
          >
            <span>Memory</span>
            <span className="tabular-nums font-mono text-[12px] text-gold/85">
              {memoryCount > 0 ? `${memoryCount} saved` : "Manage"}
            </span>
          </button>
        )}
      </aside>
    </>
  );
}
