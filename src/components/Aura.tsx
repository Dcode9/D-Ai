import { cn } from "../utils/cn";

export type AuraState = "idle" | "thinking" | "answering";

type Props = { state: AuraState; size?: number; className?: string; ring?: boolean };

/**
 * Restrained geometric workspace status indicator.
 * Replaces neon purple-blue morphing blobs with a crisp, accessible ochre/neutral mark.
 */
export function Aura({ state, size = 24, className }: Props) {
  const active = state !== "idle";
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface-2)]",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span
        className={cn(
          "h-2 w-2 rounded-full bg-[var(--accent)]",
          active && "dai-indicator-pulse",
        )}
      />
    </span>
  );
}
