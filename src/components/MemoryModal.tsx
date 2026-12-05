import { useEffect, useState } from "react";
import { getMemory, addMemoryFact, removeMemoryFact, clearMemory } from "../lib/memory";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function MemoryModal({ open, onClose }: Props) {
  const [facts, setFacts] = useState<string[]>(getMemory);
  const [newFact, setNewFact] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setFacts(getMemory());
    setConfirmClear(false);
    const onUpdate = (e: CustomEvent<string[]>) => {
      setFacts(e.detail || getMemory());
    };
    window.addEventListener("dai:memory-updated" as any, onUpdate);
    return () => window.removeEventListener("dai:memory-updated" as any, onUpdate);
  }, [open]);

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFact.trim()) return;
    const updated = addMemoryFact(newFact.trim());
    setFacts(updated);
    setNewFact("");
  };

  const handleRemove = (idx: number) => {
    const updated = removeMemoryFact(idx);
    setFacts(updated);
  };

  const handleClear = () => {
    clearMemory();
    setFacts([]);
    setConfirmClear(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="memory-modal-title"
    >
      <div
        className="absolute inset-0 bg-[var(--bg-overlay)] backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="overscroll-contain relative flex max-h-[88dvh] w-full max-w-[500px] flex-col rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="memory-modal-title" className="font-display text-[26px] leading-tight text-cream">
              Personal memory
            </h2>
            <p className="tabular-nums mt-0.5 font-sans text-[13px] text-[var(--text-muted)]">
              {facts.length} {facts.length === 1 ? "fact" : "facts"} saved across sessions
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="dai-press flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-cream/65 hover:bg-white/[.07] hover:text-cream"
            aria-label="Close memory dialog"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleAdd} className="mb-4 flex gap-2">
          <label htmlFor="dai-memory-input" className="sr-only">
            Add a personal memory fact
          </label>
          <input
            id="dai-memory-input"
            type="text"
            value={newFact}
            onChange={(e) => setNewFact(e.target.value)}
            placeholder="Example: I prefer TypeScript and concise code examples"
            className="min-w-0 flex-1 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-sans text-[16px] text-cream focus:border-[var(--border-strong)] sm:text-[14px]"
          />
          <button
            type="submit"
            disabled={!newFact.trim()}
            className="dai-press shrink-0 cursor-pointer rounded-[var(--radius-sm)] bg-[var(--accent-bright)] px-4 py-2.5 font-sans text-[14px] font-semibold text-[var(--accent-ink)] hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
          >
            Save
          </button>
        </form>

        <div className="scroll-gold overscroll-contain min-h-0 flex-1 overflow-y-auto pr-1">
          {facts.length === 0 ? (
            <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-default)] bg-white/[.02] p-6 text-center">
              <p className="font-sans text-[14.5px] font-medium text-cream">No saved facts yet</p>
              <p className="mt-1 font-sans text-[13.5px] leading-relaxed text-[var(--text-muted)]">
                Add a preference above or ask D’Ai in chat to remember details you want carried across sessions.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {facts.map((fact, idx) => (
                <li
                  key={idx}
                  className="group flex items-start justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-white/[.02] p-3 transition-colors hover:border-[var(--border-default)] hover:bg-white/[.04]"
                >
                  <span className="min-w-0 flex-1 font-sans text-[14px] leading-relaxed text-cream/90 break-words">
                    {fact}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    className="dai-press flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-cream/40 hover:bg-white/[.07] hover:text-[var(--status-danger)]"
                    title="Remove fact"
                    aria-label={`Remove memory: ${fact}`}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {facts.length > 0 && (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
            {confirmClear ? (
              <>
                <span className="font-sans text-[12.5px] text-[var(--status-danger)]">
                  Delete all {facts.length} saved {facts.length === 1 ? "fact" : "facts"}?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="dai-press cursor-pointer rounded-[var(--radius-xs)] px-2.5 py-1 font-sans text-[12.5px] text-[var(--text-muted)] hover:text-cream"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="dai-press cursor-pointer rounded-[var(--radius-xs)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2.5 py-1 font-sans text-[12.5px] font-medium text-[var(--status-danger)] hover:bg-[rgba(226,134,134,0.18)]"
                  >
                    Delete all
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="font-sans text-[12.5px] text-[var(--text-muted)]">
                  Used as background context in future chats
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="dai-press cursor-pointer rounded-[var(--radius-xs)] px-2 py-1 font-sans text-[12.5px] font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)]"
                >
                  Clear all
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
