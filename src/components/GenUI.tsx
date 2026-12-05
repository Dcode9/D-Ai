import type { ReactNode } from "react";

type Item = Record<string, any>;
export type GenSpec =
  | { type: "stats"; title?: string; items: { label: string; value: string | number; note?: string }[] }
  | { type: "table"; title?: string; columns: string[]; rows: (string | number)[][] }
  | { type: "steps"; title?: string; items: { title: string; body?: string }[] }
  | { type: "timeline"; title?: string; items: { when: string; title: string; body?: string }[] }
  | { type: "compare"; title?: string; options: { name: string; pros?: string[]; cons?: string[] }[] }
  | { type: "chart"; title?: string; unit?: string; bars: { label: string; value: number }[] }
  | { type: "callout"; title?: string; body: string; tone?: "info" | "warn" | "tip" };

const s = (v: unknown) => (v == null ? "" : String(v));

/** Inline markdown for component text: [label](https://url) links and **bold**. */
function T({ v }: { v: unknown }) {
  const str = s(v);
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0,
    m: RegExpExecArray | null,
    k = 0;
  while ((m = re.exec(str))) {
    if (m.index > last) out.push(str.slice(last, m.index));
    out.push(
      m[1] ? (
        <a
          key={k++}
          href={m[2]}
          target="_blank"
          rel="noreferrer"
          className="text-gold-2 underline decoration-gold/40 underline-offset-2 transition-colors hover:text-cream"
        >
          {m[1]}
        </a>
      ) : (
        <strong key={k++} className="font-semibold text-cream">
          {m[3]}
        </strong>
      ),
    );
    last = m.index + m[0].length;
  }
  if (last < str.length) out.push(str.slice(last));
  return <>{out}</>;
}

function Shell({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="gen-ui decode-in my-4 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
      {title && (
        <div className="border-b border-[var(--border-subtle)] bg-white/[.03] px-4 py-2.5 font-sans text-[13px] font-semibold text-cream">
          {s(title)}
        </div>
      )}
      <div className="p-4">{children}</div>
    </div>
  );
}

export function parseGenSpec(raw: string): GenSpec | null {
  try {
    const j = JSON.parse(raw) as Item;
    return j && typeof j.type === "string" ? (j as GenSpec) : null;
  } catch {
    return null;
  }
}

export function GenUI({ spec }: { spec: GenSpec }) {
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  switch (spec.type) {
    case "stats":
      return (
        <Shell title={spec.title}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {arr<Item>(spec.items).map((it, i) => (
              <div
                key={i}
                className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-code)] px-3.5 py-3"
              >
                <div className="tabular-nums font-mono text-[22px] font-medium leading-tight text-cream">
                  <T v={it.value} />
                </div>
                <div className="mt-1 font-sans text-[12.5px] font-medium text-gold/85">
                  {s(it.label)}
                </div>
                {it.note && (
                  <div className="mt-1 font-sans text-[12.5px] text-[var(--text-muted)]">
                    <T v={it.note} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Shell>
      );
    case "table":
      return (
        <Shell title={spec.title}>
          <div className="scroll-gold overscroll-contain overflow-x-auto">
            <table className="w-full border-collapse text-left font-sans text-[14px]">
              <thead>
                <tr>
                  {arr<string>(spec.columns).map((c, i) => (
                    <th
                      key={i}
                      className="border-b border-[var(--border-default)] px-3 py-2 text-[12.5px] font-semibold text-gold-2"
                    >
                      <T v={c} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {arr<unknown[]>(spec.rows).map((r, i) => (
                  <tr key={i} className="odd:bg-white/[.02]">
                    {arr<unknown>(r).map((c, j) => (
                      <td
                        key={j}
                        className="tabular-nums border-b border-[var(--border-subtle)] px-3 py-2 text-cream/90"
                      >
                        <T v={c} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Shell>
      );
    case "steps":
      return (
        <Shell title={spec.title}>
          <ol className="space-y-3">
            {arr<Item>(spec.items).map((it, i) => (
              <li key={i} className="flex gap-3">
                <span className="tabular-nums mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-code)] font-mono text-[12px] text-gold-2">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <div className="font-sans text-[15px] font-semibold text-cream">
                    <T v={it.title} />
                  </div>
                  {it.body && (
                    <div className="mt-0.5 font-sans text-[14px] leading-relaxed text-[var(--text-secondary)]">
                      <T v={it.body} />
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Shell>
      );
    case "timeline":
      return (
        <Shell title={spec.title}>
          <div className="step-rail space-y-3">
            {arr<Item>(spec.items).map((it, i) => (
              <div key={i} className="step-node">
                <div className="tabular-nums font-mono text-[12px] text-gold/85">{s(it.when)}</div>
                <div className="font-sans text-[15px] font-semibold text-cream">
                  <T v={it.title} />
                </div>
                {it.body && (
                  <div className="mt-0.5 font-sans text-[14px] leading-relaxed text-[var(--text-secondary)]">
                    <T v={it.body} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Shell>
      );
    case "compare":
      return (
        <Shell title={spec.title}>
          <div className="grid gap-3 sm:grid-cols-2">
            {arr<Item>(spec.options).map((o, i) => (
              <div
                key={i}
                className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-code)] p-3.5"
              >
                <div className="font-sans text-[15.5px] font-semibold text-cream">
                  <T v={o.name} />
                </div>
                <ul className="mt-2 space-y-1.5 font-sans text-[13.5px]">
                  {arr<string>(o.pros).map((p, j) => (
                    <li key={"p" + j} className="text-[var(--status-success)]">
                      + <T v={p} />
                    </li>
                  ))}
                  {arr<string>(o.cons).map((p, j) => (
                    <li key={"c" + j} className="text-[var(--status-danger)]">
                      − <T v={p} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Shell>
      );
    case "chart": {
      const bars = arr<Item>(spec.bars).map((b) => ({
        label: s(b.label),
        value: Number(b.value) || 0,
      }));
      const max = Math.max(1, ...bars.map((b) => b.value));
      return (
        <Shell title={spec.title}>
          <div className="space-y-2.5">
            {bars.map((b, i) => (
              <div key={i} className="flex items-center gap-3 font-sans text-[13.5px]">
                <span className="w-28 shrink-0 truncate text-cream/90" title={b.label}>
                  {b.label}
                </span>
                <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-code)]">
                  <span
                    className="absolute inset-y-0 left-0 rounded-full bg-gold"
                    style={{ width: `${(b.value / max) * 100}%` }}
                  />
                </span>
                <span className="tabular-nums w-16 shrink-0 text-right font-mono text-[12px] text-gold-2">
                  {b.value}
                  {spec.unit ? ` ${s(spec.unit)}` : ""}
                </span>
              </div>
            ))}
          </div>
        </Shell>
      );
    }
    case "callout": {
      const tone =
        spec.tone === "warn"
          ? "border-[var(--status-warn)]/40 text-cream"
          : spec.tone === "tip"
            ? "border-[var(--status-success)]/40 text-cream"
            : "border-[var(--border-default)] text-cream";
      return (
        <div className={`gen-ui decode-in my-4 rounded-[var(--radius-md)] border bg-[var(--bg-surface)] px-4 py-3 ${tone}`}>
          {spec.title && <div className="font-sans text-[14.5px] font-semibold">{s(spec.title)}</div>}
          <div className="mt-0.5 font-sans text-[14px] leading-relaxed text-[var(--text-secondary)]">
            <T v={spec.body} />
          </div>
        </div>
      );
    }
    default:
      return null;
  }
}

const BARE = /(^|\n)(\{\s*"type"\s*:\s*"(?:stats|table|steps|timeline|compare|chart|callout)")/;

/** Models sometimes drop the ```dai-ui fence; wrap a bare spec object so it still renders. */
export function wrapBareGenUI(text: string): string {
  let out = "";
  let rest = text;
  for (let guard = 0; guard < 6; guard++) {
    const m = BARE.exec(rest);
    if (!m) break;
    const start = m.index + m[1].length;
    const head = rest.slice(0, start);
    if (((out + head).match(/```/g) || []).length % 2 === 1) break;
    let depth = 0,
      inStr = false,
      esc = false,
      end = -1;
    for (let i = start; i < rest.length; i++) {
      const c = rest[i];
      if (inStr) {
        if (esc) esc = false;
        else if (c === "\\") esc = true;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') inStr = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) {
        end = i + 1;
        break;
      }
    }
    if (end < 0) return out + head + "\n```dai-ui\n" + rest.slice(start);
    out += head + "\n```dai-ui\n" + rest.slice(start, end) + "\n```\n";
    rest = rest.slice(end);
  }
  return out + rest;
}
