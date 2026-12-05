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
        <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[var(--bg-canvas)] px-5 text-center text-[var(--text-primary)]">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-7 text-left">
            <h1 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Something went wrong
            </h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
              An unexpected error interrupted the workspace view. Reloading restores your saved chats.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="btn-press mt-5 inline-flex h-11 cursor-pointer items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-[14.5px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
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
