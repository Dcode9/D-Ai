import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getUser, signInWithGoogle, signOut, onAuthStateChange } from "../lib/supabase";

type Props = {
  open: boolean;
  onClose: () => void;
  savedChatsCount: number;
  memoryFactsCount: number;
};

export function AccountModal({ open, onClose, savedChatsCount, memoryFactsCount }: Props) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getUser().then(setUser);
    const sub = onAuthStateChange((u) => {
      setUser(u);
    });
    return () => sub.unsubscribe();
  }, []);

  if (!open) return null;

  const handleSignIn = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error("Sign in failed:", err);
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await signOut();
      setUser(null);
    } catch (err) {
      console.error("Sign out failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const fullName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "User";
  const email = user?.email;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dai-account-title"
    >
      <div
        className="absolute inset-0 bg-[var(--bg-scrim)]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="dai-enter dai-scroll relative max-h-[88vh] w-full max-w-[400px] overflow-y-auto rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-overlay)]">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2
            id="dai-account-title"
            className="font-display text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]"
          >
            {user ? "Account" : "Sign in to D’Ai"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-press flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
            aria-label="Close account dialog"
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

        <div className="space-y-5">
          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-3.5">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="dai-img-frame h-12 w-12 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[16px] font-semibold text-[var(--accent-hover)]">
                    {fullName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[15.5px] font-semibold text-[var(--text-primary)]">
                    {fullName}
                  </h3>
                  <p className="truncate text-[13px] text-[var(--text-secondary)]">{email}</p>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--status-success)]">
                    <span>Cloud sync active</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-3.5">
                  <div className="text-[12.5px] text-[var(--text-secondary)]">Saved chats</div>
                  <div className="tabular-nums mt-1 font-mono text-[22px] font-medium text-[var(--text-primary)]">
                    {savedChatsCount}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-3.5">
                  <div className="text-[12.5px] text-[var(--text-secondary)]">Memory facts</div>
                  <div className="tabular-nums mt-1 font-mono text-[22px] font-medium text-[var(--text-primary)]">
                    {memoryFactsCount}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={loading}
                className="btn-press h-12 w-full cursor-pointer rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-4 text-[14.5px] font-medium text-[var(--status-danger)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Signing out…" : "Sign out"}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
                Sign in with your D’Verse Google account to sync chats and personal memory across devices.
              </p>

              <button
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="btn-press flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-[var(--accent)] px-5 text-[15px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.92 2.29-1.97 2.99v2.48h3.19c1.86-1.71 2.94-4.24 2.94-7.24 0-.4-.04-.78-.11-1.15h-.14zM12.17 22c2.65 0 4.88-.88 6.51-2.38l-3.19-2.48c-.88.59-2.01.94-3.32.94-2.55 0-4.72-1.72-5.49-4.04H3.38v2.56C5 19.83 8.33 22 12.17 22zM6.68 14.04a5.88 5.88 0 0 1 0-3.78V7.7H3.38a9.84 9.84 0 0 0 0 8.9l3.3-2.56zm5.49-8.12c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.97 14.82 2 12.17 2 8.33 2 5 4.17 3.38 7.7l3.3 2.56c.77-2.32 2.94-4.34 5.49-4.34z"
                  />
                </svg>
                <span>{loading ? "Connecting…" : "Continue with Google"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
