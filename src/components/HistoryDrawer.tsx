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

const IC = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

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
          "fixed inset-0 z-30 bg-[var(--bg-scrim)] transition-opacity duration-200",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Chat history"
        aria-hidden={!open}
        className={cn(
          "fixed left-0 top-0 z-40 flex h-full w-[min(320px,88vw)] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[var(--shadow-overlay)] transition-transform duration-200 ease-[var(--ease-out)]",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-2 px-3 pb-2 pt-3">
          <div className="relative flex min-w-0 flex-1 items-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-2)] focus-within:border-[var(--accent-border)]">
            <svg
              className="ml-3 h-4 w-4 shrink-0 text-[var(--text-muted)]"
              viewBox="0 0 24 24"
              {...IC}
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
              placeholder="Search chats…"
              className="h-11 w-full bg-transparent px-2.5 text-[16px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] sm:text-[14px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="btn-press mr-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Clear search"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" {...IC}>
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history"
            className="btn-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" {...IC}>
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
            className="btn-press mx-3 mb-2 flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 text-[14.5px] font-medium text-[var(--text-primary)] hover:border-[var(--border-default)] hover:bg-[var(--bg-surface-3)]"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" {...IC}>
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            <span>New chat</span>
          </button>
        )}

        <div className="dai-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {conversations.length === 0 && (
            <div className="mx-2 mt-4 rounded-xl border border-dashed border-[var(--border-default)] p-4">
              <p className="text-[14px] font-medium text-[var(--text-primary)]">No saved chats yet</p>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                Start a conversation in the workspace and your history will appear here.
              </p>
            </div>
          )}
          {conversations.length > 0 && filteredConversations.length === 0 && (
            <p className="px-3 pt-4 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              No chats matching “{searchQuery}”.
            </p>
          )}

          {groups.map((g) => (
            <div key={g.label} className="mb-3">
              <div className="px-3 pb-1.5 pt-2 text-[12px] font-medium text-[var(--text-muted)]">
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
                        "btn-press block min-h-[44px] w-full cursor-pointer rounded-xl px-3 py-2.5 pr-12 text-left text-[14px]",
                        c.id === activeId
                          ? "bg-[var(--bg-surface-3)] font-medium text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      <span className="line-clamp-1">{c.title || "New chat"}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${c.title || "chat"}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(c.id);
                      }}
                      className="btn-press absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" {...IC}>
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
          <div className="border-t border-[var(--border-subtle)] p-3">
            <button
              type="button"
              onClick={() => {
                try {
                  navigator.vibrate?.(8);
                } catch {}
                onMemory();
                onClose();
              }}
              className="btn-press flex h-11 w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 text-[14px] text-[var(--text-primary)] hover:border-[var(--border-default)]"
            >
              <span className="font-medium">Personal memory</span>
              <span className="tabular-nums font-mono text-[12.5px] text-[var(--accent-hover)]">
                {memoryCount > 0 ? `${memoryCount} saved` : "Manage"}
              </span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
