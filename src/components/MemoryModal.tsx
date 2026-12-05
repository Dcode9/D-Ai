import { useEffect, useState } from "react";
import { getMemory, addMemoryFact, removeMemoryFact, clearMemory } from "../lib/memory";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function MemoryModal({ open, onClose }: Props) {
  const [facts, setFacts] = useState<string[]>(getMemory);
  const [newFact, setNewFact] = useState("");

  useEffect(() => {
    setFacts(getMemory());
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
    if (window.confirm("Clear all remembered personal facts?")) {
      clearMemory();
      setFacts([]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dai-memory-title"
    >
      <div
        className="absolute inset-0 bg-[var(--bg-scrim)]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="dai-enter relative flex max-h-[88vh] w-full max-w-[520px] flex-col rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-overlay)]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="dai-memory-title"
              className="font-display text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]"
            >
              Personal memory
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              <span className="tabular-nums font-mono">{facts.length}</span>{" "}
              {facts.length === 1 ? "fact" : "facts"} saved across sessions
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
            aria-label="Close personal memory"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleAdd} className="mb-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="dai-memory-input" className="sr-only">
            Add a personal memory fact
          </label>
          <input
            id="dai-memory-input"
            type="text"
            value={newFact}
            onChange={(e) => setNewFact(e.target.value)}
            placeholder="e.g. I work primarily in TypeScript and React"
            className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-3.5 text-[16px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] sm:text-[14px]"
          />
          <button
            type="submit"
            disabled={!newFact.trim()}
            className="btn-press h-11 shrink-0 cursor-pointer rounded-xl bg-[var(--accent)] px-4 text-[14px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Remember
          </button>
        </form>

        <div className="dai-scroll min-h-0 flex-1 overflow-y-auto pr-1">
          {facts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-default)] p-6 text-center">
              <p className="text-[14px] font-medium text-[var(--text-primary)]">
                Nothing remembered yet
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                Add preferences above, or ask D’Ai during a chat to remember details for future sessions.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {facts.map((fact, idx) => (
                <li
                  key={idx}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2.5"
                >
                  <span className="min-w-0 flex-1 text-[14px] leading-relaxed text-[var(--text-primary)]">
                    {fact}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    className="btn-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)]"
                    title="Remove fact"
                    aria-label="Remove fact"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 6h18" />
                      <path d="M8 6V4h8v2" />
                      <path d="M6 6l1 14h10l1-14" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {facts.length > 0 && (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
            <span className="text-[12.5px] text-[var(--text-muted)]">
              Included silently as workspace context
            </span>
            <button
              type="button"
              onClick={handleClear}
              className="btn-press min-h-[36px] cursor-pointer rounded-lg px-2.5 text-[13px] font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)]"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
