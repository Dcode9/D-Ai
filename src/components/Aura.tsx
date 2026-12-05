import { cn } from "../utils/cn";

export type AuraState = "idle" | "thinking" | "answering";

type Props = { state: AuraState; size?: number; className?: string; ring?: boolean };

/**
 * Morphing grainy gradient orb in D'Ai's warm obsidian and burnished brass palette.
 */
export function Aura({ state, size = 56, className, ring = true }: Props) {
  const palette =
    state === "thinking"
      ? { "--c1": "#c9a86a", "--c2": "#8c6a32", "--c3": "#3d2f18" }
      : state === "answering"
        ? { "--c1": "#e8d3a0", "--c2": "#c9a04a", "--c3": "#47371b" }
        : { "--c1": "#a68548", "--c2": "#c9a86a", "--c3": "#2c2418" };

  return (
    <div
      className={cn("aura", `aura--${state}`, className)}
      style={{ width: size, height: size, ...(palette as React.CSSProperties) }}
      aria-hidden="true"
    >
      <div className="aura__shape">
        <div className="aura__layer aura__layer--a" />
        <div className="aura__layer aura__layer--b" />
      </div>
      {ring && <div className="aura__ring" />}
    </div>
  );
}
