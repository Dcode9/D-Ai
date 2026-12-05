import { useEffect, useRef, useState } from "react";

export type GradientMode = "idle" | "send" | "think" | "image" | "respond" | "final";

/** Preserve exported state hook for compatibility without rendering purple-blue ambient blobs. */
export function useGradientMode(messages: any[], state: string): GradientMode {
  const [pulse, setPulse] = useState<GradientMode | null>(null);
  const prevBusy = useRef(false);
  const busy = state !== "idle" || messages.some((m) => m?.streaming);
  useEffect(() => {
    let t: number | undefined;
    if (busy && !prevBusy.current) {
      setPulse("send");
      t = window.setTimeout(() => setPulse(null), 750);
    } else if (!busy && prevBusy.current) {
      setPulse("final");
      t = window.setTimeout(() => setPulse(null), 2200);
    }
    prevBusy.current = busy;
    return () => {
      if (t) window.clearTimeout(t);
    };
  }, [busy]);
  if (pulse === "send" && busy) return "send";
  if (!busy) return pulse === "final" ? "final" : "idle";
  const last = messages[messages.length - 1];
  const steps: any[] = last?.work?.steps || [];
  if (steps.some((s) => s.type === "image_gen" && s.isLive)) return "image";
  if (last?.role === "assistant" && String(last.content || "").trim().length > 0) return "respond";
  return "think";
}

/** Calm, distraction-free studio ground (no purple-blue AI blobs or glow filters). */
export function Ambient(_props: { mode: GradientMode; visible?: boolean }) {
  return null;
}
