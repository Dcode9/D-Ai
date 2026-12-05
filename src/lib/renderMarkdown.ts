import katex from "katex";
import { marked } from "marked";

/**
 * Pre-processes text to extract LaTeX math formulas and replace them with safe placeholders.
 * This prevents markdown parsers from mangling LaTeX underscores, asterisks, and pipes.
 */
export function processMathAndMarkdown(rawText: string): string {
  if (!rawText) return "";

  const mathPlaceholders: Map<string, { math: string; display: boolean }> = new Map();
  let counter = 0;

  let text = rawText.replace(
    /(\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\])/g,
    (_, _full, math1, math2) => {
      const math = (math1 || math2 || "").trim();
      const placeholder = `%%%KATEX_BLOCK_${counter++}%%%`;
      mathPlaceholders.set(placeholder, { math, display: true });
      return `\n\n${placeholder}\n\n`;
    },
  );

  const currencyPlaceholders: Map<string, string> = new Map();
  let currCounter = 0;
  text = text.replace(/(?:\\\$|\$)(?=\d)/g, () => {
    const p = `%%%CURRENCY_${currCounter++}%%%`;
    currencyPlaceholders.set(p, "$");
    return p;
  });

  text = text.replace(
    /(?:(?<!\\)\$([^\$\n]+?)(?<!\\)\$|\\\((.+?)\\\))/g,
    (_, math1, math2) => {
      const math = (math1 || math2 || "").trim();
      if (!math) return "";
      const placeholder = `%%%KATEX_INLINE_${counter++}%%%`;
      mathPlaceholders.set(placeholder, { math, display: false });
      return placeholder;
    },
  );

  let html = marked.parse(text, { gfm: true, breaks: true }) as string;

  html = html.replace(
    /<table>([\s\S]*?)<\/table>/g,
    `<div class="my-4 overflow-x-auto dai-scroll rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]">
      <table class="w-full min-w-[480px] border-collapse text-left text-[14px] leading-relaxed">$1</table>
    </div>`,
  );

  html = html.replace(
    /<thead>/g,
    '<thead class="border-b border-[var(--border-default)] bg-[var(--bg-surface-2)]">',
  );
  html = html.replace(/<tbody>/g, '<tbody class="divide-y divide-[var(--border-subtle)]">');
  html = html.replace(/<tr>/g, '<tr class="hover:bg-[var(--bg-surface-2)]/60">');

  html = html.replace(
    /<th([^>]*)>/g,
    '<th$1 class="px-4 py-2.5 text-[13.5px] font-semibold text-[var(--text-primary)] whitespace-nowrap">',
  );

  html = html.replace(
    /<td([^>]*)>/g,
    '<td$1 class="px-4 py-2.5 text-[var(--text-primary)] align-top text-[14px]">',
  );

  html = html.replace(
    /<blockquote>([\s\S]*?)<\/blockquote>/g,
    '<blockquote class="my-4 rounded-r-lg border-l-2 border-[var(--accent)] bg-[var(--bg-surface)] px-4 py-2.5 text-[var(--text-secondary)]">$1</blockquote>',
  );

  html = html.replace(
    /<a\s+href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g,
    (_full, href, extraAttrs, linkText) => {
      const isExternal = href.startsWith("http://") || href.startsWith("https://");
      const icon = isExternal
        ? `<svg class="inline-block h-3 w-3 shrink-0 opacity-75 ml-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`
        : "";
      const target = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${href}"${extraAttrs}${target} class="inline-flex items-center font-medium text-[var(--accent-hover)] hover:text-[var(--text-primary)] underline underline-offset-3">${linkText}${icon}</a>`;
    },
  );

  html = html.replace(
    /(?<!<pre[^>]*>[\s\S]*?)<code>([^<]+)<\/code>(?![\s\S]*?<\/pre>)/g,
    '<code class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-1.5 py-0.5 font-mono text-[13px] text-[var(--text-primary)] break-all">$1</code>',
  );

  mathPlaceholders.forEach(({ math, display }, placeholder) => {
    try {
      const renderedMath = katex.renderToString(math, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      });

      if (display) {
        const wrapped = `<div class="katex-display-wrapper my-4 overflow-x-auto dai-scroll rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-center">${renderedMath}</div>`;
        html = html.replace(new RegExp(`<p>\\s*${placeholder}\\s*<\\/p>`, "g"), wrapped);
        html = html.replace(placeholder, wrapped);
      } else {
        html = html.replace(
          placeholder,
          `<span class="katex-inline-wrapper px-0.5">${renderedMath}</span>`,
        );
      }
    } catch (e) {
      console.warn("KaTeX rendering error:", e);
      html = html.replace(placeholder, display ? `$$${math}$$` : `$${math}$`);
    }
  });

  currencyPlaceholders.forEach((symbol, p) => {
    html = html.replaceAll(p, symbol);
  });

  return html;
}
