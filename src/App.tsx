import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { ChatInput } from "./components/ChatInput";
import { Header } from "./components/Header";
import { HistoryDrawer } from "./components/HistoryDrawer";
import { WikiDrawer, wikiTitleFromHref } from "./components/WikiDrawer";
import { Messages } from "./components/Messages";
import { PromptSuggestions } from "./components/PromptSuggestions";
import { useChat } from "./hooks/useChat";
import { getMemory } from "./lib/memory";
import { getUser, onAuthStateChange } from "./lib/supabase";
import { cn } from "./utils/cn";

const AccountModal = lazy(() =>
  import("./components/AccountModal").then((m) => ({ default: m.AccountModal })),
);
const MemoryModal = lazy(() =>
  import("./components/MemoryModal").then((m) => ({ default: m.MemoryModal })),
);
const CodeStudio = lazy(() =>
  import("./components/CodeStudio").then((m) => ({ default: m.CodeStudio })),
);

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
  const [codeStudioOpen, setCodeStudioOpen] = useState(false);
  const [studioCode, setStudioCode] = useState<string>("");
  const [studioTitle, setStudioTitle] = useState<string>("Code Studio");
  const [user, setUser] = useState<User | null>(null);
  const [memoryCount, setMemoryCount] = useState<number>(() => getMemory().length);

  const empty = chat.messages.length === 0 && chat.state === "idle";
  const busy = chat.state !== "idle";

  useEffect(() => {
    getUser().then(setUser);
    const sub = onAuthStateChange((u) => setUser(u));
    return () => sub.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) void import("./lib/memorySync").then((m) => m.pullMemory());
  }, [user]);

  useEffect(() => {
    const updateCount = () => setMemoryCount(getMemory().length);
    window.addEventListener("dai:memory-updated", updateCount as EventListener);
    return () => window.removeEventListener("dai:memory-updated", updateCount as EventListener);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        chat.newChat();
      } else if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        setCodeStudioOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setHistoryOpen(false);
        setWikiOpen(false);
        setAccountOpen(false);
        setMemoryOpen(false);
        setCodeStudioOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chat]);

  const handleOpenStudio = (codeToOpen?: string, customTitle?: string) => {
    if (codeToOpen) {
      setStudioCode(codeToOpen);
    }
    if (customTitle) {
      setStudioTitle(customTitle);
    }
    setCodeStudioOpen(true);
  };

  return (
    <div
      className="relative flex h-full flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]"
      style={{ overflow: "clip" }}
    >
      <a href="#main-content" className="skip-link">
        Skip to workspace
      </a>

      <Header
        onHistory={() => setHistoryOpen(true)}
        onNewChat={chat.newChat}
        onMemory={() => setMemoryOpen(true)}
        onAccount={() => setAccountOpen(true)}
        onStudio={() => handleOpenStudio()}
        historyOpen={historyOpen}
        studioOpen={codeStudioOpen}
        memoryCount={memoryCount}
        user={user}
      />

      <main id="main-content" className="absolute inset-0 z-10 min-w-0">
        {chat.breadcrumbs.length > 1 && (
          <div className="absolute inset-x-3 top-[64px] z-20 mx-auto flex max-w-[780px] items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5">
            <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto text-[13px]">
              <span className="shrink-0 font-mono text-[12px] text-[var(--text-muted)]">
                Branch
              </span>
              {chat.breadcrumbs.map((crumb, idx) => {
                const isCurrent = idx === chat.breadcrumbs.length - 1;
                return (
                  <div key={crumb.id} className="flex shrink-0 items-center gap-1.5">
                    {idx > 0 && (
                      <span className="text-[var(--text-muted)]" aria-hidden="true">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => !isCurrent && chat.openConversation(crumb.id)}
                      className={cn(
                        "btn-press min-h-[32px] cursor-pointer rounded-lg px-2 py-1 text-[13px]",
                        isCurrent
                          ? "bg-[var(--accent-soft)] font-medium text-[var(--accent-hover)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      {crumb.title}
                    </button>
                  </div>
                );
              })}
            </div>

            {chat.siblingBranches.length > 1 && (
              <div className="flex shrink-0 items-center gap-1.5 text-[12.5px] text-[var(--text-secondary)]">
                <label htmlFor="dai-branch-select" className="sr-only">
                  Switch sibling branch
                </label>
                <select
                  id="dai-branch-select"
                  value={chat.activeId || ""}
                  onChange={(e) => chat.openConversation(e.target.value)}
                  className="min-h-[36px] cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-2 py-1 text-[13px] text-[var(--text-primary)]"
                >
                  {chat.siblingBranches.map((sib) => (
                    <option key={sib.id} value={sib.id}>
                      {sib.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        <div className="absolute inset-0">
          {chat.isLoadingChat && (
            <div
              role="status"
              aria-label="Loading conversation"
              className="absolute inset-0 z-30 flex items-start justify-center bg-[var(--bg-canvas)]/90 px-4 pt-24"
            >
              <div className="w-full max-w-[780px] space-y-5">
                <div className="ml-auto h-12 w-2/5 rounded-2xl dai-skeleton" />
                <div className="space-y-2.5">
                  <div className="h-4 w-3/4 dai-skeleton" />
                  <div className="h-4 w-full dai-skeleton" />
                  <div className="h-4 w-5/6 dai-skeleton" />
                </div>
              </div>
            </div>
          )}

          <div
            ref={scrollRef}
            onScroll={onScroll}
            className={cn(
              "dai-scroll absolute inset-0 overflow-y-auto overflow-x-hidden pb-[148px] pt-[calc(64px+env(safe-area-inset-top))]",
              empty && "flex items-center justify-center",
            )}
          >
            {empty ? (
              <div className="mx-auto flex w-full max-w-[680px] flex-col items-start gap-7 px-4 pb-8 sm:px-6">
                <div className="dai-enter space-y-2">
                  <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.35rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--text-primary)] [text-wrap:balance]">
                    What are we working on?
                  </h1>
                  <p className="max-w-[52ch] text-[15px] leading-[1.6] text-[var(--text-secondary)]">
                    Chat, analyze images, generate visuals, or prototype interactive code in one workspace.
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
                onOpenStudio={handleOpenStudio}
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
                scrollRef.current?.scrollTo({
                  top: scrollRef.current.scrollHeight,
                  behavior: "smooth",
                });
              }}
              aria-label="Scroll to latest message"
              className="btn-press dai-enter absolute bottom-[140px] left-1/2 z-20 flex h-11 w-11 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-2)]"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 5v14" />
                <path d="M19 12l-7 7-7-7" />
              </svg>
            </button>
          )}
        </div>

        <div className="dai-composer-fade absolute inset-x-0 bottom-0 z-30 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] pt-5 sm:px-5">
          <ChatInput
            onSend={chat.send}
            onStop={chat.stop}
            busy={busy}
            mode={chat.mode}
            onMode={chat.setMode}
            onOpenStudio={() => handleOpenStudio()}
          />
        </div>
      </main>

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

        {codeStudioOpen && (
          <CodeStudio
            open={codeStudioOpen}
            onClose={() => setCodeStudioOpen(false)}
            initialCode={studioCode || undefined}
            title={studioTitle}
            onSendToChat={(prompt) => {
              setCodeStudioOpen(false);
              chat.send(prompt);
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
