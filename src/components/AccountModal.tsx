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
    "Account";
  const email = user?.email;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div
        className="absolute inset-0 bg-[var(--bg-overlay)] backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="overscroll-contain relative max-h-[88dvh] w-full max-w-[400px] overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
        <div className="relative mb-5 flex items-center justify-between gap-3">
          <h2 id="account-modal-title" className="font-display text-[26px] leading-tight text-cream">
            {user ? "Account" : "Sign in"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="dai-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-cream/65 hover:bg-white/[.07] hover:text-cream"
            aria-label="Close account dialog"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="relative space-y-4">
          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="dai-img-frame h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-default)] bg-gold/15 font-display text-lg text-gold-2">
                    {fullName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-sans text-[15.5px] font-semibold text-cream">{fullName}</h3>
                  {email && <p className="truncate font-sans text-[13px] text-[var(--text-muted)]">{email}</p>}
                  <div className="mt-1 inline-flex items-center gap-1.5 font-sans text-[12px] text-[var(--status-success)]">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                    <span>Synced</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 font-sans">
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-white/[.02] p-3.5 text-center">
                  <div className="text-[12.5px] text-[var(--text-muted)]">Saved chats</div>
                  <div className="tabular-nums mt-1 font-mono text-[22px] font-medium text-cream">
                    {savedChatsCount}
                  </div>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-white/[.02] p-3.5 text-center">
                  <div className="text-[12.5px] text-[var(--text-muted)]">Remembered facts</div>
                  <div className="tabular-nums mt-1 font-mono text-[22px] font-medium text-cream">
                    {memoryFactsCount}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={loading}
                className="dai-press h-11 w-full cursor-pointer rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 font-sans text-[14.5px] font-medium text-[var(--status-danger)] hover:bg-[rgba(226,134,134,0.18)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Signing out…" : "Sign out"}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="font-sans text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
                Sign in to sync your saved chats and personal memory across devices.
              </p>

              <button
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="dai-press flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-5 font-sans text-[15px] font-medium text-cream hover:border-[var(--border-strong)] hover:bg-gold/12 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.665-5.17 3.665-9.12z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.13C3.25 21.37 7.33 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.57H1.26C.46 8.16 0 9.99 0 12s.46 3.84 1.26 5.43l4.02-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.25 2.63 1.26 6.57l4.02 3.14c.95-2.83 3.6-4.96 6.72-4.96z"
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
