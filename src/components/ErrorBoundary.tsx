import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("D'Ai runtime error captured by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[var(--bg-canvas)] px-5 py-8 text-center text-[var(--text-primary)]"
        >
          <div className="w-full max-w-[420px] rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-7 shadow-[0_16px_48px_rgba(0,0,0,0.45)]">
            <div
              className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
              aria-hidden="true"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <h1 className="font-display text-[28px] leading-tight text-cream">
              Unable to render this view
            </h1>
            <p className="mt-2 font-sans text-[14.5px] leading-relaxed text-[var(--text-muted)]">
              A rendering error interrupted the workspace. Reloading restores your saved chats and session.
            </p>
            {this.state.error?.message && (
              <p className="mt-3 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-code)] px-3 py-2 font-mono text-[12px] text-[var(--text-secondary)] break-words text-left">
                {this.state.error.message}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="dai-press mt-6 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-bright)] px-5 font-sans text-[14.5px] font-semibold text-[var(--accent-ink)] hover:bg-cream"
            >
              Reload D’Ai
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
