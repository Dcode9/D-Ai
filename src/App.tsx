import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Ambient } from "./components/Ambient";
import { ChatInput } from "./components/ChatInput";
import { Header } from "./components/Header";
import { HistoryDrawer } from "./components/HistoryDrawer";
import { WikiDrawer, wikiTitleFromHref } from "./components/WikiDrawer";
import { Messages } from "./components/Messages";
import { PromptSuggestions } from "./components/PromptSuggestions";
const AccountModal = lazy(() => import("./components/AccountModal").then((m) => ({ default: m.AccountModal })));
const MemoryModal = lazy(() => import("./components/MemoryModal").then((m) => ({ default: m.MemoryModal })));
import { SvgDefs } from "./components/SvgDefs";
import { useChat } from "./hooks/useChat";
import { getMemory } from "./lib/memory";
import { getUser, onAuthStateChange } from "./lib/supabase";
import { cn } from "./utils/cn";

export default function App() {
  const chat = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showJump, setShowJump] = useState(false);
  const onScroll = () => {
    const el = scrollRef.current;
    if (el) setShowJump(el.scrollHeight - el.scrollTop - el.clientHeight > 260);
  };
  const [historyOpen, setHistoryOpen] = useState(false);
  const [wikiOpen, setWikiOpen] = useState(false);
  const [wikiReq, setWikiReq] = useState<{ title: string; n: number } | null>(null);

  useEffect(() => {
    const onWiki = (e: Event) => {
      const t = (e as CustomEvent).detail?.title as string | undefined;
      if (!t) return;
      setWikiReq({ title: t, n: Date.now() });
      setWikiOpen(true);
    };
    // Wikipedia links inside answers open the sidebar page instead of leaving the chat
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.closest("aside")) return;
      const t = wikiTitleFromHref(a.href);
      if (!t) return;
      e.preventDefault();
      onWiki(new CustomEvent("x", { detail: { title: t } }));
    };
    window.addEventListener("dai:open-wiki", onWiki);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("dai:open-wiki", onWiki);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const [accountOpen, setAccountOpen] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [memoryCount, setMemoryCount] = useState<number>(() => getMemory().length);

  const empty = chat.messages.length === 0 && chat.state === "idle";
  const busy = chat.state !== "idle";

  // Auth state tracking
  useEffect(() => {
    getUser().then(setUser);
    const sub = onAuthStateChange((u) => setUser(u));
    return () => sub.unsubscribe();
  }, []);

  // Memory follows the account: pull + merge once signed in
  useEffect(() => {
    if (user) void import("./lib/memorySync").then((m) => m.pullMemory());
  }, [user]);

  // Memory count listener
  useEffect(() => {
    const updateCount = () => setMemoryCount(getMemory().length);
    window.addEventListener("dai:memory-updated", updateCount as EventListener);
    return () => window.removeEventListener("dai:memory-updated", updateCount as EventListener);
  }, []);

  // Global keyboard shortcuts (Ctrl/Cmd+K: New Chat, Escape: Close Overlays)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        chat.newChat();
      } else if (e.key === "Escape") {
        setHistoryOpen(false);
        setAccountOpen(false);
        setMemoryOpen(false);
        setWikiOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chat]);

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]"
      style={{ overflow: "clip" }}
    >
      <a href="#main-content" className="skip-link">
        Skip to conversation
      </a>

      <SvgDefs />
      <Ambient mode="idle" visible={empty} />

      <Header
        onHistory={() => setHistoryOpen(true)}
        onNewChat={chat.newChat}
        onMemory={() => setMemoryOpen(true)}
        onAccount={() => setAccountOpen(true)}
        historyOpen={historyOpen}
        memoryCount={memoryCount}
        user={user}
      />

      <main id="main-content" className="absolute inset-0 z-10">
        {/* Branch Breadcrumb Navigation Bar (when viewing a branch) */}
        {chat.breadcrumbs.length > 1 && (
          <nav
            aria-label="Conversation lineage"
            className="absolute inset-x-3 top-[calc(62px+env(safe-area-inset-top))] z-20 mx-auto flex max-w-[740px] items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-3 py-1.5 backdrop-blur-md"
          >
            <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto font-sans text-[12.5px]">
              <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-gold/80">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="6" cy="5" r="2" />
                  <circle cx="6" cy="19" r="2" />
                  <circle cx="18" cy="9" r="2" />
                  <path d="M6 7v10" />
                  <path d="M18 11c0 4-6 3-12 6" />
                </svg>
                <span>Lineage</span>
              </span>
              {chat.breadcrumbs.map((crumb, idx) => {
                const isCurrent = idx === chat.breadcrumbs.length - 1;
                return (
                  <div key={crumb.id} className="flex shrink-0 items-center gap-1.5">
                    {idx > 0 && (
                      <span className="text-gold/40" aria-hidden="true">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => !isCurrent && chat.openConversation(crumb.id)}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "dai-press rounded-[var(--radius-xs)] px-1.5 py-0.5 cursor-pointer",
                        isCurrent
                          ? "bg-gold/15 font-medium text-gold-2"
                          : "text-cream/70 hover:bg-white/[.05] hover:text-cream",
                      )}
                    >
                      {crumb.title}
                    </button>
                  </div>
                );
              })}
            </div>

            {chat.siblingBranches.length > 1 && (
              <div className="flex shrink-0 items-center gap-1.5 font-sans text-[12px] text-[var(--text-muted)]">
                <label htmlFor="dai-branch-select" className="sr-only">
                  Switch branch
                </label>
                <select
                  id="dai-branch-select"
                  value={chat.activeId || ""}
                  onChange={(e) => chat.openConversation(e.target.value)}
                  className="cursor-pointer rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[12px] text-cream"
                >
                  {chat.siblingBranches.map((sib) => (
                    <option key={sib.id} value={sib.id}>
                      {sib.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </nav>
        )}

        {/* Chat scroller */}
        <div className="absolute inset-0">
          {chat.isLoadingChat && (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/35 backdrop-blur-[1px]"
            >
              <div className="flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 text-cream shadow-lg">
                <span className="font-sans text-[14px]">Loading conversation…</span>
              </div>
            </div>
          )}

          <div
            ref={scrollRef}
            onScroll={onScroll}
            className={cn(
              "scroll-gold absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain pb-[calc(96px+env(safe-area-inset-bottom))] pt-[calc(60px+env(safe-area-inset-top))] scroll-pt-[calc(64px+env(safe-area-inset-top))]",
              empty && "flex items-center justify-center",
            )}
          >
            {empty ? (
              <div className="mx-auto flex w-full max-w-[680px] flex-col items-center gap-5 px-5 pb-10 text-center">
                <div className="rise space-y-2">
                  <h1 className="font-display text-[36px] leading-[1.15] tracking-[-0.015em] text-cream [text-wrap:balance] sm:text-[46px]">
                    What shall we make?
                  </h1>
                  <p className="mx-auto max-w-[44ch] font-sans text-[15px] leading-relaxed text-[var(--text-muted)] [text-wrap:pretty]">
                    Ask a question, inspect an image, generate visuals, or prototype code in one workspace.
                  </p>
                </div>
                <PromptSuggestions
                  conversations={chat.conversations}
                  onSelectPrompt={(prompt) => chat.send(prompt)}
                />
              </div>
            ) : (
              <Messages
                messages={chat.messages}
                state={chat.state}
                onBranch={(msgId) => chat.createBranch(chat.activeId || undefined, msgId)}
                onRegenerate={(prompt) => chat.send(prompt)}
              />
            )}
          </div>

          {showJump && !empty && (
            <button
              type="button"
              onClick={() => {
                try {
                  navigator.vibrate?.(8);
                } catch {}
                scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
              }}
              aria-label="Scroll to latest message"
              title="Scroll to latest message"
              className="dai-press rise absolute bottom-[calc(94px+env(safe-area-inset-bottom))] left-1/2 z-20 flex h-10 w-10 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] text-cream shadow-[0_4px_18px_rgba(0,0,0,0.45)] hover:border-[var(--border-strong)]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14" />
                <path d="M19 12l-7 7-7-7" />
              </svg>
            </button>
          )}
        </div>

        {/* Composer */}
        <div className="dai-glass-bottom absolute inset-x-0 bottom-0 z-30 px-3 pb-[calc(10px+env(safe-area-inset-bottom))] pt-3 sm:px-5">
          <ChatInput
            onSend={chat.send}
            onStop={chat.stop}
            busy={busy}
            mode={chat.mode}
            onMode={chat.setMode}
          />
        </div>
      </main>

      {/* Saved Chats History Drawer */}
      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        conversations={chat.conversations}
        activeId={chat.activeId}
        onOpen={chat.openConversation}
        onDelete={chat.deleteConversation}
        onNewChat={chat.newChat}
        onMemory={() => setMemoryOpen(true)}
        memoryCount={memoryCount}
      />

      <WikiDrawer open={wikiOpen} onClose={() => setWikiOpen(false)} request={wikiReq} />

      <Suspense fallback={null}>
        <AccountModal
          open={accountOpen}
          onClose={() => setAccountOpen(false)}
          savedChatsCount={chat.conversations.length}
          memoryFactsCount={memoryCount}
        />

        <MemoryModal open={memoryOpen} onClose={() => setMemoryOpen(false)} />
      </Suspense>
    </div>
  );
}
